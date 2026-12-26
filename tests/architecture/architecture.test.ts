import fs from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../..')
const SRC = path.join(ROOT, 'src')

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}

const sourceFiles = walk(SRC).filter((file) => /\.(ts|tsx)$/.test(file))

function read(file: string) {
  return fs.readFileSync(file, 'utf8')
}

function importSpecifiers(file: string): string[] {
  const text = read(file)
  const specifiers: string[] = []
  for (const match of text.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
    specifiers.push(match[1])
  }
  return specifiers.filter((specifier) => specifier.startsWith('@/') || specifier.startsWith('.'))
}

function relative(prefix: string) {
  return path.relative(ROOT, prefix).split(path.sep).join('/')
}

function filesUnder(prefix: string) {
  const dir = path.join(ROOT, prefix)
  return walk(dir).filter((file) => /\.(ts|tsx)$/.test(file))
}

function resolveImport(fromFile: string, specifier: string): string | null {
  const base = specifier.startsWith('@/')
    ? path.join(SRC, specifier.slice(2))
    : path.resolve(path.dirname(fromFile), specifier)
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ]
  return candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? null
}

describe('architecture boundaries', () => {
  it('keeps common business-agnostic (only the documented shell may read config/services)', () => {
    const violations: string[] = []
    for (const file of filesUnder('src/common')) {
      const isShell = relative(file).startsWith('src/common/components/layouts/')
      for (const specifier of importSpecifiers(file)) {
        if (specifier.startsWith('@/features') || specifier.startsWith('@/mocks') || specifier.startsWith('@/industries')) {
          violations.push(`${relative(file)} → ${specifier}`)
          continue
        }
        if (!isShell && (specifier.startsWith('@/config') || specifier.startsWith('@/services'))) {
          violations.push(`${relative(file)} → ${specifier}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('never lets services import mock data, features or UI', () => {
    const violations: string[] = []
    for (const file of filesUnder('src/services')) {
      for (const specifier of importSpecifiers(file)) {
        if (
          specifier.startsWith('@/mocks') ||
          specifier.startsWith('@/features') ||
          specifier.startsWith('@/common/components')
        ) {
          violations.push(`${relative(file)} → ${specifier}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('keeps industries independent of features, mock data and UI', () => {
    const violations: string[] = []
    for (const file of filesUnder('src/industries')) {
      for (const specifier of importSpecifiers(file)) {
        if (
          specifier.startsWith('@/features') ||
          specifier.startsWith('@/mocks') ||
          specifier.startsWith('@/common/components') ||
          specifier.startsWith('@/services')
        ) {
          violations.push(`${relative(file)} → ${specifier}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('only mutates the mock database from feature services and mocks', () => {
    const violations = sourceFiles
      .filter((file) => /mockDb\.(mutate|reset)\(/.test(read(file)))
      .filter(
        (file) =>
          !relative(file).startsWith('src/mocks/') && !/\/services\/[^/]+\.ts$/.test(relative(file)),
      )
      .map(relative)
    expect(violations).toEqual([])
  })

  it('keeps feature services free of React, Next.js and UI component imports', () => {
    const violations: string[] = []
    const serviceFiles = sourceFiles.filter((file) => /\/features\/[^/]+\/services\//.test(relative(file)))
    for (const file of serviceFiles) {
      const text = read(file)
      if (/from '(react|react-dom|next\/[^']+)'/.test(text)) {
        violations.push(`${relative(file)} imports React/Next`)
      }
      for (const specifier of importSpecifiers(file)) {
        if (
          specifier.includes('/components/') ||
          specifier.includes('/pages/') ||
          specifier.startsWith('@/common/components') ||
          specifier.startsWith('@/common/hooks')
        ) {
          violations.push(`${relative(file)} → ${specifier}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('does not import another feature’s pages or deep component files', () => {
    const violations: string[] = []
    for (const file of filesUnder('src/features')) {
      const ownFeature = relative(file).split('/')[2]
      for (const specifier of importSpecifiers(file)) {
        const match = specifier.match(/^@\/features\/([^/]+)(?:\/(.*))?$/)
        if (!match || match[1] === ownFeature) continue
        const target = match[1]
        const rest = match[2] ?? ''
        if (rest.startsWith('pages')) {
          violations.push(`${relative(file)} → ${specifier}`)
        }
        if (rest.startsWith('components/')) {
          const isPublicSubEntry = rest === 'components' || rest === 'components/index'
          if (!isPublicSubEntry) violations.push(`${relative(file)} → ${specifier}`)
        }
        expect(target).toMatch(/^[a-z-]+$/)
      }
    }
    expect(violations).toEqual([])
  })

  it('does not depend on browser business-data persistence', () => {
    const violations = sourceFiles
      .filter((file) => /\b(localStorage|sessionStorage)\b/.test(read(file)))
      .map(relative)
    expect(violations).toEqual([])
  })

  it('has no circular imports between source modules', () => {
    const graph = new Map<string, string[]>()
    for (const file of sourceFiles) {
      const targets = importSpecifiers(file)
        .map((specifier) => resolveImport(file, specifier))
        .filter((target): target is string => Boolean(target))
      graph.set(file, targets)
    }

    const cycles: string[][] = []
    const visiting = new Set<string>()
    const visited = new Set<string>()
    const stack: string[] = []

    function visit(node: string) {
      if (visited.has(node)) return
      if (visiting.has(node)) {
        const start = stack.indexOf(node)
        cycles.push([...stack.slice(start), node].map((item) => relative(item)))
        return
      }
      visiting.add(node)
      stack.push(node)
      for (const next of graph.get(node) ?? []) visit(next)
      stack.pop()
      visiting.delete(node)
      visited.add(node)
    }

    for (const node of graph.keys()) visit(node)
    expect(cycles).toEqual([])
  })
})
