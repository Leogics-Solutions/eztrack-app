import { BASE_URL } from './config';
import { getScopedHeaders } from './apiHelpers';
import type { PartyRemarkOwner } from './InvoiceService';

// Document Types and Interfaces
export interface DocumentTypeInfo {
  id: number;
  key: string;
  label: string;
  category: string;
  direction: string;
  priority: string;
  description: string;
}

export interface StructuredFields {
  [key: string]: unknown;
  exchange_rate?: number;
  // Transfer Note fields
  transfer_note_number?: string;
  date?: string;
  shipped_to?: string;
  company_name?: string;
  items?: Array<{
    description?: string;
    quantity_cartons?: number;
    quantity_pallets?: string;
  }>;
  transporter?: {
    lorry_driver_name?: string;
    ic_number?: string;
    lorry_number?: string;
  };
  // Delivery Order fields
  do_number?: string;
  po_number?: string;
  sender?: string;
  receiver?: string;
  // Weighbridge Ticket fields
  weighbridge_number?: string;
  gross_weight?: number;
  tare_weight?: number;
  net_weight?: number;
  vehicle?: string;
}

export interface ExtractedMetadata {
  customs_review?: { note: string; resolution?: string; evidence?: { id: number; label: string }[]; mixed_shipment?: boolean; related_ids?: number[]; parts?: { label: string; pages: number[] }[] };
  source_filename?: string;
  numbers_parsed?: string[];
  type_key?: string;
  extraction_method?: string;
  structured_fields?: StructuredFields;
}

export interface DuplicateDocument {
  id: number;
  reference_number: string;
  document_date: string;
  document_type_key: string;
  created_at: string;
}

export interface LinkedInvoice {
  id: number;
  document_id?: number | null;
  invoice_no?: string | null;
  po_number?: string | null;
  invoice_date?: string | null;
  vendor_name?: string | null;
  customer_name?: string | null;
  currency?: string | null;
  total?: number | null;
  upload_status?: string | null;
  s3_key?: string | null;
  original_filename?: string | null;
}

export type DocumentLinkType =
  | 'SUPPORTING'
  | 'QUANTITY_TO_FULFILMENT'
  | 'FULFILMENT_TO_VALUE'
  | 'VALUE_TO_PAYMENT'
  | 'INTERNAL_TRANSFER'
  | 'supporting';

export interface DocumentLink {
  id: number;
  parent_document_id?: number;
  child_document_id?: number;
  link_type?: DocumentLinkType | string | null;
  direction?: 'AP' | 'AR' | 'NEUTRAL' | null;
  notes?: string | null;
  created_at?: string | null;
}

export interface Document {
  id: number;
  samudra_remarks?: string | null;
  coey_remarks?: string | null;
  document_type: DocumentTypeInfo;
  reference_number: string;
  document_date: string;
  category: string;
  direction: string;
  duplicate_count?: number | null;
  duplicate_group_id?: string | null;
  is_duplicate?: boolean;
  amount_total?: number | null;
  weight_kg?: number | null;
  quantity?: number | null;
  filename?: string | null;
  description?: string | null;
  upload_status?: string;
  customs_review_enabled?: boolean;
  upload_history?: {
    received_at?: string; file_index?: number; file_count?: number; filenames: string[];
    pages: {page: number; page_type?: string; model_type?: string; status?: string}[];
  };
  extracted_metadata?: ExtractedMetadata | null;
  structured_fields?: StructuredFields | null;
  raw_text?: string | null;
  preview_url?: string | null;
  duplicate_documents?: DuplicateDocument[] | null;
  is_linked?: boolean;
  linked_invoice_count?: number;
  linked_invoices?: LinkedInvoice[] | null;
  parent_links?: DocumentLink[] | null;
  child_links?: DocumentLink[] | null;
  matches?: unknown[] | null;
  created_at?: string;
  updated_at?: string;
  organization_id?: number;
  user_id?: number;
}

export interface ListDocumentsParams {
  uploaded_today_myt?: boolean;
  page?: number;
  page_size?: number;
  search?: string;
  direction?: 'AP' | 'AR' | 'NEUTRAL';
  category?: string;
  document_type_key?: string;
  start_date?: string;
  end_date?: string;
  min_amount?: number;
  max_amount?: number;
  upload_status?: string;
  is_linked?: boolean;
}

export interface ListDocumentsData {
  documents: Document[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ListDocumentsResponse {
  success: boolean;
  data: ListDocumentsData;
  message: string;
}

/**
 * List all documents for the current user with pagination and filters
 * GET /documents/records
 */
export async function listDocuments(
  params?: ListDocumentsParams
): Promise<ListDocumentsResponse> {
  const queryParams = new URLSearchParams();

  if (params?.page !== undefined) {
    queryParams.append('page', params.page.toString());
  }
  if (params?.page_size !== undefined) {
    queryParams.append('page_size', params.page_size.toString());
  }
  if (params?.search) {
    queryParams.append('search', params.search);
  }
  if (params?.direction) {
    queryParams.append('direction', params.direction);
  }
  if (params?.category) {
    queryParams.append('category', params.category);
  }
  if (params?.document_type_key) {
    queryParams.append('document_type_key', params.document_type_key);
  }
  if (params?.start_date) {
    queryParams.append('start_date', params.start_date);
  }
  if (params?.end_date) {
    queryParams.append('end_date', params.end_date);
  }
  if (params?.min_amount !== undefined) {
    queryParams.append('min_amount', params.min_amount.toString());
  }
  if (params?.max_amount !== undefined) {
    queryParams.append('max_amount', params.max_amount.toString());
  }
  if (params?.upload_status) {
    queryParams.append('upload_status', params.upload_status);
  }
  if (params?.is_linked !== undefined) {
    queryParams.append('is_linked', params.is_linked.toString());
  }
  if (params?.uploaded_today_myt) {
    queryParams.append('uploaded_today_myt', 'true');
  }

  const url = `${BASE_URL}/documents/records${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to list documents');
  }

  return response.json();
}

export interface GetDocumentResponse {
  success: boolean;
  data: Document;
  message: string;
}

/**
 * Get a single document by ID with preview and extracted data
 * GET /documents/records/{document_id}
 */
export async function getDocument(documentId: number): Promise<GetDocumentResponse> {
  const url = `${BASE_URL}/documents/records/${documentId}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to get document');
  }

  return response.json();
}

export interface DeleteDocumentResponse {
  success: boolean;
  message: string;
  data: null;
}

export interface BulkDeleteDocumentsRequest {
  document_ids: number[];
}

export interface BulkDeleteDocumentsData {
  deleted_count: number;
  deleted_ids: number[];
  total_requested: number;
}

export interface BulkDeleteDocumentsResponse {
  success: boolean;
  message: string;
  data: BulkDeleteDocumentsData;
}

/**
 * Delete a single document
 * DELETE /documents/records/{document_id}
 */
export async function deleteDocument(documentId: number): Promise<DeleteDocumentResponse> {
  const url = `${BASE_URL}/documents/records/${documentId}`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to delete document');
  }

  return response.json();
}

/**
 * Bulk delete multiple documents
 * POST /documents/records/delete-bulk
 */
export async function bulkDeleteDocuments(
  documentIds: number[]
): Promise<BulkDeleteDocumentsResponse> {
  const url = `${BASE_URL}/documents/records/delete-bulk`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify({
      document_ids: documentIds,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to delete documents');
  }

  return response.json();
}

export interface UpdateDocumentRequest {
  reference_number?: string;
  document_date?: string;
  amount_total?: number;
  weight_kg?: number;
  quantity?: number;
  description?: string;
  exchange_rate?: number;
  extracted_metadata?: {
    structured_fields?: StructuredFields & {
      exchange_rate?: number;
    };
  };
}

export interface UpdateDocumentResponse {
  success: boolean;
  data: Document;
  message: string;
}

/**
 * Update a document
 * PUT /documents/records/{document_id}
 */
export async function updateDocument(
  documentId: number,
  data: UpdateDocumentRequest
): Promise<UpdateDocumentResponse> {
  const url = `${BASE_URL}/documents/records/${documentId}`;

  const response = await fetch(url, {
    method: 'PUT',
    headers: getScopedHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to update document');
  }

  return response.json();
}

export async function updateDocumentPartyRemark(
  documentId: number,
  owner: PartyRemarkOwner,
  remarks: string
): Promise<string | null> {
  const response = await fetch(`${BASE_URL}/documents/records/${documentId}/remarks/${owner}`, {
    method: 'PUT',
    headers: getScopedHeaders(),
    body: JSON.stringify({ remarks }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(result?.message || result?.detail || 'Failed to update remark');
  }
  return result.data.remarks;
}

export interface CreateDocumentLinkRequest {
  parent_document_id: number;
  child_document_id: number;
  link_type: DocumentLinkType;
  direction?: 'AP' | 'AR' | 'NEUTRAL';
  notes?: string;
}

export interface DocumentLinkResponse {
  success: boolean;
  data: DocumentLink;
  message: string;
}

/** Link a supporting document to an invoice's companion document. */
export async function createDocumentLink(
  data: CreateDocumentLinkRequest
): Promise<DocumentLinkResponse> {
  const response = await fetch(`${BASE_URL}/documents/links`, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.detail || error.error || 'Failed to link document');
  }

  return response.json();
}

/** Remove a supporting-document link without deleting either document. */
export async function deleteDocumentLink(linkId: number): Promise<void> {
  const response = await fetch(`${BASE_URL}/documents/links/${linkId}`, {
    method: 'DELETE',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.detail || error.error || 'Failed to unlink document');
  }
}

export async function downloadReviewedPages(documentId: number, partId: number): Promise<void> {
  const response = await fetch(BASE_URL + '/documents/records/' + documentId + '/review-pages/' + partId, {
    headers: getScopedHeaders(),
  });
  if (!response.ok) throw new Error('Could not download the reviewed pages. Refresh the document and try again.');
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = 'document-' + documentId + '-part-' + (partId + 1) + '.pdf';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function customsResolutionLabel(value?: string): string | undefined {
  if (value === 'split_verified') return 'Shipments verified separately';
  if (value === 'shipment_only') return 'Shipment verified · final invoice outstanding';
}
