import type { StoredFile, UploadOptions } from './types'

/**
 * Contract for file storage (product images, invoices, imports).
 * Implement it when the storage provider is selected.
 */
export interface StorageAdapter {
  upload(file: Blob, options?: UploadOptions): Promise<StoredFile>
  remove(key: string): Promise<void>
  getUrl(key: string): Promise<string>
}

export type { StoredFile, UploadOptions } from './types'
