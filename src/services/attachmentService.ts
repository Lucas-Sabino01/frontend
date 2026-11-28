import { api } from "./api"
import type { Attachment, AttachmentType, ID } from "@/types/liftcore"

export const attachmentService = {
  async list(planId: ID): Promise<Attachment[]> {
    const { data } = await api.get<Attachment[]>(`/rigging-plans/${planId}/attachments`)
    return data
  },

  async upload(planId: ID, file: File, type: AttachmentType): Promise<Attachment> {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("type", type)

    const { data } = await api.post<Attachment>(`/rigging-plans/${planId}/attachments`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    return data
  },

  async download(planId: ID, attachmentId: ID, filename: string): Promise<void> {
    const response = await api.get(`/rigging-plans/${planId}/attachments/${attachmentId}`, {
      responseType: "blob",
    })

    const blobUrl = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement("a")
    link.href = blobUrl
    link.setAttribute("download", filename)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(blobUrl)
  },

  async getPreviewUrl(planId: ID, attachmentId: ID, contentType?: string): Promise<string | null> {
    try {
      const response = await api.get(`/rigging-plans/${planId}/attachments/${attachmentId}`, {
        responseType: "blob",
      })
      const rawBlob =
        response.data instanceof Blob
          ? response.data
          : new Blob([response.data], contentType ? { type: contentType } : undefined)
      if (!rawBlob || rawBlob.size === 0) return null

      const mime = rawBlob.type?.startsWith("image/")
        ? rawBlob.type
        : contentType?.startsWith("image/")
        ? contentType
        : "image/png"
      const typedBlob = rawBlob.type === mime ? rawBlob : new Blob([rawBlob], { type: mime })

      return await new Promise<string | null>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null)
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(typedBlob)
      })
    } catch {
      return null
    }
  },

  async delete(planId: ID, attachmentId: ID): Promise<void> {
    await api.delete(`/rigging-plans/${planId}/attachments/${attachmentId}`)
  },
}
