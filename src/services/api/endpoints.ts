export type EndpointParamValue = string | number

export type EndpointParams = Record<string, EndpointParamValue>

/**
 * Resolves a route template such as "/products/:id" into "/products/prd_001".
 * Feature services own their concrete endpoint templates once the backend
 * contract exists; this module only defines the shared path convention.
 */
export function buildEndpoint(
  template: string,
  params: EndpointParams = {},
): string {
  return template.replace(/:([A-Za-z0-9_]+)/g, (_match: string, key: string) => {
    const value = params[key]
    return value === undefined ? `:${key}` : encodeURIComponent(String(value))
  })
}
