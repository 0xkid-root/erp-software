export interface StoredFile {
  key: string
  name: string
  url: string
  size: number
  mimeType: string
  uploadedAt: string
}

export interface UploadOptions {
  folder?: string
  fileName?: string
  contentType?: string
}
