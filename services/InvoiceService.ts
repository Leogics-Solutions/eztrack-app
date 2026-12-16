/**
 * Invoice Service
 * Simple functions to call invoice-related endpoints
 */

import { BASE_URL } from './config';
import { getScopedHeaders, getScopedHeadersForFormData } from './apiHelpers';

// Types
export type DocumentType = 'auto' | 'invoice' | 'petty_cash' | 'petty_cash_summary' | 'claims_compilation' | 'claims_compilation_director' | 'claims_compilation_staff' | 'commercial_invoice' | 'expense_receipt' | 'transport_receipt' | 'pos_receipt' | 'weighbridge_ticket' | 'delivery_order' | 'transfer_note' | 'payment_voucher' | 'bank_proof' | 'purchase_order' | 'custom_form' | 'bill_of_lading' | 'combined_docs' | 'handwritten_invoice';

export type DocumentDirection = 'AP' | 'AR' | 'NEUTRAL';
export interface InvoiceLineItem {
  id: number;
  line_number?: number;
  description: string;
  quantity: number;
  unit_price: number;
  discount?: number;
  uom?: string;
  tax_rate?: number;
  line_total: number;
  account_type?: string;
  account_name?: string;
}

export interface BankReconciliation {
  status: 'reconciled';
  transaction_id: number;
  statement_id: number;
  account_number: string;
  transaction_date: string;
  transaction_amount: number;
  transaction_description: string;
  match_score: number;
  match_type: 'auto' | 'manual' | 'suggested';
  reconciled_at: string;
  notes?: string | null;
}

export interface LinkedDocument {
  id: number;
  reference_number?: string | null;
  document_type: string;
  preview_url?: string | null;
}

export type PaymentProofStatus = 'proved' | 'partial' | 'mismatch' | 'needs_review' | 'no_proof';

export interface PaymentProofMatchedLine {
  line_id: number;
  line_number?: number | null;
  line_amount: number;
  line_description?: string | null;
  line_date?: string | null;
  line_terms?: string[];
  transaction?: {
    document_id?: number | null;
    amount?: number | null;
    date?: string | null;
    reference?: string | null;
    description?: string | null;
  } | null;
  match_confidence?: number | null;
  match_reasons?: string[];
  candidate_count?: number | null;
}

export interface PaymentProofDetails {
  status?: PaymentProofStatus | string;
  match_level?: string | null;
  confidence?: number | null;
  matched_lines?: PaymentProofMatchedLine[];
  proof_document_ids?: number[];
  transactions?: Array<Record<string, unknown>>;
}

export interface Invoice {
  id: number;
  document_id?: number | null;
  invoice_no: string;
  invoice_date: string;
  vendor_name: string;
  vendor_address?: string;
  vendor_company_reg_no?: string;
  vendor_phone?: string;
  customer_name?: string;
  samudra_remarks?: string | null;
  coey_remarks?: string | null;
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  status?: string;
  created_at?: string;
  original_filename?: string | null;
  tags?: string | null;
  preview_url?: string | null;
  pages_processed?: number;
  processing_time_seconds?: number;
  // URLs for each uploaded page (when provided by multi-page endpoints)
  page_files?: string[];
  lines?: InvoiceLineItem[];
  // Bank reconciliation status (for list endpoint)
  bank_recon_status?: 'reconciled' | null;
  // Bank reconciliation details (for detail endpoint)
  bank_reconciliation?: BankReconciliation | null;
  // Duplicate detection fields
  is_duplicate?: boolean;
  original_invoice_id?: number | null;
  duplicate_group_id?: string | null;
  duplicate_count?: number | null;
  // Handwriting detection fields
  is_handwritten?: boolean | null;
  handwriting_clarity?: 'clear' | 'unclear' | 'mixed' | null;
  // Linked supporting documents
  linked_documents?: LinkedDocument[] | null;
  // Claim compilation payment-proof reconciliation fields
  payment_proof_status?: PaymentProofStatus | string | null;
  payment_proof_checked_at?: string | null;
  payment_proof_details?: PaymentProofDetails | null;
  // MYR conversion fields (when invoice currency is not MYR)
  total_in_myr?: number | null;
  exchange_rate?: number | null;
  // Status tracking fields
  missing_do?: boolean;
  missing_custom_form?: boolean;
  missing_bill_of_lading?: boolean;
  support_checks?: Record<string, {
    state: 'verified' | 'review' | 'missing' | 'not_applicable';
    reason: string;
    documents: number[];
    type?: string | null;
  }> | null;
  custom_form_link_needs_review?: boolean;
  bill_of_lading_link_needs_review?: boolean;
  is_bank_reconciled?: boolean;
  // Finance record / Malaysia compliance summary fields
  finance_record_id?: number | null;
  compliance_check_id?: number | null;
  compliance_status?: 'pass' | 'warning' | 'fail' | 'needs_review' | null;
  compliance_readiness_score?: number | null;
  compliance_findings_count?: number | null;
  requires_wht_review?: boolean;
  requires_k1_review?: boolean;
  requires_sst_review?: boolean;
  requires_einvoice_review?: boolean;
  compliance_action_items?: string[];
  // Supplier statement links
  supplier_statement_links?: Array<{
    id: number;
    supplier_statement_line_item_id: number;
    invoice_id: number;
    match_type: 'auto' | 'manual';
    match_score?: number | null;
    notes?: string | null;
    created_at?: string;
    updated_at?: string;
    line_item?: {
      id: number;
      supplier_statement_id: number;
      transaction_date: string;
      amount: number;
      payment_amount?: number | null;
      is_paid: boolean;
      payment_date?: string | null;
      currency?: string;
    };
    statement?: {
      id: number;
      supplier_name?: string;
      statement_date_from?: string;
      statement_date_to?: string;
      total_amount?: number;
      currency?: string;
    };
  }>;
  // Project assignment
  project_id?: number | null;
  project_name?: string | null;
  project_code?: string | null;
}

export interface UploadInvoiceResponse {
  success: boolean;
  data: Invoice;
  message: string;
}

// S3 Upload Types
export interface UploadIntentRequest {
  filename: string;
  content_type: string;
  size_bytes?: number;
  document_type?: DocumentType;
  direction?: DocumentDirection;
  project_id?: number | null;
}

export interface UploadIntentResponse {
  success: boolean;
  data: {
    document_id: number;
    upload_url: string;
    s3_key: string;
    s3_bucket: string;
    required_headers: Record<string, string>;
    expires_in: number;
  };
  message: string;
}

export interface ConfirmUploadResponse {
  success: boolean;
  data: {
    document_id: number;
    status: string;
    size_bytes: number;
    content_type: string;
    processing_started: boolean;
    invoice_no?: string;
    vendor_name?: string;
    processing_time_seconds?: number;
    pages_processed?: number;
  };
  message: string;
}

export type InvoiceStatus = 'DRAFT' | 'VALIDATED' | 'POSTED' | 'PAID';
export type InvoiceSortField =
  | 'id'
  | 'party_name'
  | 'invoice_no'
  | 'project_name'
  | 'invoice_date'
  | 'created_at'
  | 'currency'
  | 'total'
  | 'status';
export type SortOrder = 'asc' | 'desc';

export interface ListInvoicesParams {
  page?: number;
  page_size?: number;
  sort_by?: InvoiceSortField;
  sort_order?: SortOrder;
  search?: string;
  status?: InvoiceStatus[];
  /** Repeatable on the wire as `direction=AP&direction=AR` (SQL IN). Omit for no direction filter. */
  direction?: DocumentDirection[];
  vendor_id?: number;
  vendor_name?: string;
  currency?: string;
  min_amount?: number;
  max_amount?: number;
  tag?: string;
  start_date?: string; // YYYY-MM-DD
  end_date?: string; // YYYY-MM-DD
  date_range?: 'today' | 'week' | 'month' | 'quarter' | 'year';
  month?: number; // 1–12
  year?: number;
  // Status filters
  missing_do?: boolean;
  missing_po?: boolean;
  missing_custom_form?: boolean;
  needs_document_review?: boolean;
  missing_bill_of_lading?: boolean;
  not_bank_reconciled?: boolean;
  // Compliance-review filters (mirror the requires_*_review response flags)
  requires_wht_review?: boolean;
  requires_k1_review?: boolean;
  requires_sst_review?: boolean;
  requires_einvoice_review?: boolean;
  project_id?: number;
}

export interface ListInvoicesData {
  invoices: Invoice[];
  verification?: Record<
    string,
    {
      status: string;
      ok: boolean;
    }
  >;
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ListInvoicesResponse {
  success: boolean;
  data: ListInvoicesData;
  message: string;
}

export interface GetInvoiceResponse {
  success: boolean;
  data: Invoice;
  message: string;
}

// Validation types
export interface InvoiceValidationAdditionalCosts {
  shipping_fee: string;
  shipping_discount: string;
  shipping_discount_subtotal: string;
  shipping_fee_sst: string;
  service_tax_on_shipping: string;
  voucher_discount: string;
  coin_discount: string;
  service_charge: string;
  platform_fee: string;
  net_additional: string;
}

export interface InvoiceValidationTotals {
  subtotal: string;
  tax: string;
  total: string;
}

export interface InvoiceValidationVerification {
  ok: boolean;
  errors: string[];
  warnings: string[];
  header: InvoiceValidationTotals;
  calc: InvoiceValidationTotals & {
    additional_costs: InvoiceValidationAdditionalCosts;
  };
}

export interface ValidateInvoiceData {
  ok: boolean;
  status: string;
  errors: string[];
  warnings: string[];
  verification: InvoiceValidationVerification;
}

export interface ValidateInvoiceResponse {
  success: boolean;
  data: ValidateInvoiceData;
  message: string;
}

export interface VerifyInvoiceVerification {
  ok: boolean;
  errors: string[];
  warnings: string[];
  header: InvoiceValidationTotals;
  calc: InvoiceValidationTotals & {
    additional_costs: InvoiceValidationAdditionalCosts;
  };
}

export interface VerifyInvoiceData {
  invoice_id: number;
  verification: VerifyInvoiceVerification;
}

export interface VerifyInvoiceResponse {
  success: boolean;
  data: VerifyInvoiceData;
  message: string;
}

export interface UpdateInvoiceRequest {
  invoice_no?: string;
  invoice_date?: string;
  vendor_id?: number;
  status?: string;

  // Vendor
  vendor_name?: string;
  vendor_address?: string;
  vendor_company_reg_no?: string;
  vendor_company_reg_no_old?: string;
  vendor_sst_number?: string;
  vendor_tin_number?: string;
  vendor_phone?: string;
  vendor_email?: string;

  // Customer
  customer_name?: string;
  customer_company_reg_no?: string;
  customer_address?: string;
  customer_sst_number?: string;

  // Amounts
  subtotal?: number;
  tax?: number;
  total?: number;
  service_tax?: number;
  sst?: number;
  gst?: number;
  shipping_fee?: number;
  shipping_discount?: number;
  shipping_discount_subtotal?: number;
  shipping_fee_sst?: number;
  voucher_discount?: number;
  coin_discount?: number;
  platform_fee?: number;
  service_charge?: number;
  other_charges?: number;

  // Banking / payment
  bank_name?: string;
  bank_account_number?: string;
  bank_beneficiary_name?: string;
  bank_swift_code?: string;
  payment_terms?: string;
  payment_method?: string;
  due_date?: string;

  // Misc
  remarks?: string;
  tags?: string;
  currency?: string;
  exchange_rate?: number;
  project_id?: number | null;
}

export interface UpdateInvoiceResponse {
  success: boolean;
  data: Partial<Invoice>;
  message: string;
}

export interface ManualCompliancePassRequest {
  notes?: string;
}

export interface ManualCompliancePassResponse {
  success: boolean;
  data: {
    id?: number;
    status?: 'pass' | 'warning' | 'fail' | 'needs_review';
    readiness_score?: number | null;
    findings?: unknown[];
  } | null;
  message?: string;
}

export type PartyRemarkOwner = 'samudra' | 'coey';
export const PARTY_REMARK_COLUMNS = {
  samudra: { field: 'samudra_remarks', label: 'Samudra Remarks' },
  coey: { field: 'coey_remarks', label: 'Coey Remarks' },
} as const;

export interface UpdatePartyRemarkResponse {
  success: boolean;
  data: {
    invoice_id: number;
    owner: PartyRemarkOwner;
    remarks: string | null;
  };
  message: string;
}

// Payments
export interface InvoicePayment {
  id: number;
  invoice_id: number;
  amount: number;
  payment_date: string;
  payment_method: string;
  reference?: string | null;
  remarks?: string | null;
}

export interface AddPaymentRequest {
  amount: number;
  payment_date: string;
  payment_method: string;
  reference?: string;
  remarks?: string;
}

export interface AddPaymentResponse {
  success: boolean;
  data: InvoicePayment;
  message: string;
}

export interface DeleteInvoiceResponse {
  success: boolean;
  data: null;
  message: string;
}

export interface BulkDeleteInvoicesRequest {
  invoice_ids: number[];
}

export interface BulkDeleteInvoicesData {
  deleted_count: number;
  deleted_ids: number[];
  total_requested: number;
}

export interface BulkDeleteInvoicesResponse {
  success: boolean;
  data: BulkDeleteInvoicesData;
  message: string;
}

export interface AddLineItemRequest {
  description: string;
  quantity: number;
  unit_price: number;
  discount?: number;
  uom?: string;
  tax_rate?: number;
  line_total: number;
}

export interface AddLineItemResponse {
  success: boolean;
  data: InvoiceLineItem;
  message: string;
}

export interface UpdateLineItemRequest {
  description?: string;
  quantity?: number;
  unit_price?: number;
  discount?: number;
  uom?: string;
  tax_rate?: number;
  line_total?: number;
  account_id?: number | null;
}

export interface UpdateLineItemResponse {
  success: boolean;
  data: Partial<InvoiceLineItem>;
  message: string;
}

export interface DeleteLineItemResponse {
  success: boolean;
  data: null;
  message: string;
}

// Batch Upload Types
export interface BatchJob {
  job_id: string;
  invoice_id?: number;
  filename: string;
  file_type: string;
}

export interface BatchUploadResponse {
  success: boolean;
  data: {
    jobs: BatchJob[];
    total_files: number;
    failures?: Array<{
      filename: string;
      file_type: string;
      reason: string;
      index?: number;
    }>;
  };
  message: string;
}

// S3 Batch Upload Types (presigned URL flow)
export interface BatchUploadIntentFileMeta {
  filename: string;
  content_type: string;
  size_bytes: number;
  direction?: DocumentDirection;
  project_id?: number | null;
}

export interface BatchUploadIntentItem {
  index?: number;
  document_id: string | number;
  upload_url: string;
  s3_key?: string;
  filename?: string;
  content_type?: string;
}

export interface BatchUploadIntentResponse {
  success: boolean;
  data: {
    items: BatchUploadIntentItem[];
    s3_bucket?: string;
    expires_in?: number;
    auto_classify?: boolean;
    remark?: string;
    total_files?: number;
  };
  message?: string;
}

export interface BatchConfirmResponse {
  success: boolean;
  data: {
    jobs: BatchJob[];
    total_files: number;
  };
  message: string;
}

function guessContentTypeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
}

function getFileContentType(file: File): string {
  return file.type || guessContentTypeFromFilename(file.name);
}

async function uploadToPresignedUrl(uploadUrl: string, file: File, contentType: string): Promise<void> {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType,
    },
    body: file,
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');

    // Best-effort parse of S3's XML error response:
    // <Error><Code>...</Code><Message>...</Message>...</Error>
    let s3Code: string | undefined;
    let s3Message: string | undefined;
    try {
      if (details && typeof DOMParser !== 'undefined') {
        const doc = new DOMParser().parseFromString(details, 'application/xml');
        s3Code = doc.querySelector('Code')?.textContent?.trim() || undefined;
        s3Message = doc.querySelector('Message')?.textContent?.trim() || undefined;
      }
    } catch {
      // ignore parsing errors
    }

    // Request IDs are very helpful for AWS support / CloudTrail debugging.
    // Note: they may be unavailable unless S3 CORS ExposeHeaders allows them.
    const requestId =
      response.headers.get('x-amz-request-id') ||
      response.headers.get('x-amz-requestid') ||
      undefined;
    const hostId = response.headers.get('x-amz-id-2') || undefined;

    console.error('[S3 PUT] Upload failed', {
      urlHost: (() => {
        try { return new URL(uploadUrl).host; } catch { return undefined; }
      })(),
      filename: file.name,
      size: file.size,
      contentType,
      status: response.status,
      statusText: response.statusText,
      s3Code,
      s3Message,
      requestId,
      hostId,
      responseBodySnippet: details ? details.slice(0, 1200) : undefined,
    });

    const parts: string[] = [];
    if (s3Code) parts.push(s3Code);
    if (s3Message) parts.push(s3Message);
    if (requestId) parts.push(`requestId=${requestId}`);
    const extra = parts.length > 0 ? ` | ${parts.join(' | ')}` : '';

    throw new Error(`S3 upload failed (${response.status} ${response.statusText})${extra}`);
  }
}

export type BatchJobStatus = 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED';

export interface BatchJobStatusData {
  id: string;
  user_id: number;
  file_path: string;
  file_type: string;
  original_filename: string;
  status: BatchJobStatus;
  invoice_id: number | null;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export type GetBatchJobResponse =
  | { success: true; data: { data: BatchJobStatusData } }
  | { success: false; error: { message: string; status?: number } };

export interface ListBatchJobsParams {
  job_ids?: string[];
}

export interface BatchJobListItem {
  id: string;
  status: BatchJobStatus;
  invoice_id: number | null;
  original_filename: string;
  created_at: string;
}

export interface ListBatchJobsResponse {
  success: boolean;
  data: {
    jobs: BatchJobListItem[];
    total_jobs: number;
  };
  message: string;
}

export interface InvoiceFileDownload {
  blob: Blob;
  contentType: string | null;
  filename?: string | null;
}

export interface BulkVerifyInvoiceResult {
  status: string;
  ok: boolean;
  errors: string[];
  warnings: string[];
  header: InvoiceValidationTotals;
  calc: InvoiceValidationTotals & {
    additional_costs: InvoiceValidationAdditionalCosts;
  };
}

export interface BulkVerifyInvoicesResponse {
  success: boolean;
  data: {
    verification: Record<string, BulkVerifyInvoiceResult>;
  };
  message: string;
}

export interface ExportInvoicesRequest {
  invoice_ids: number[];
  template?: 'default' | 'xero_bill' | 'xero_sales' | 'autocount';
}

export type ExportInvoicesCsvResponse = InvoiceFileDownload;
export type DownloadInvoicesZipResponse = InvoiceFileDownload;

export interface CheckDuplicateInvoiceParams {
  invoice_no: string;
  vendor_id?: number;
  vendor_name?: string;
}

export interface DuplicateInvoiceInfo {
  id: number;
  invoice_no: string;
  vendor_name: string;
  total: number;
  invoice_date: string;
  created_at: string;
  status: string;
}

export interface CheckDuplicateInvoiceResponse {
  success: boolean;
  data: {
    is_duplicate: boolean;
    existing_invoice: DuplicateInvoiceInfo | null;
  };
  message: string;
}

export interface InvoiceStatisticsFilters {
  start_date?: string;
  end_date?: string;
  vendor_id?: number;
  status?: InvoiceStatus;
  date_range?: 'today' | 'week' | 'month' | 'quarter' | 'year';
}

export interface InvoiceStatisticsSummary {
  total_invoices: number;
  total_value: number;
  average_invoice_value: number;
}

export interface InvoiceStatisticsStatusBucket {
  count: number;
  total_value: number;
}

export interface InvoiceStatisticsTopVendor {
  vendor_id: number;
  vendor_name: string;
  invoice_count: number;
  total_spent: number;
}

export interface InvoiceStatisticsCategory {
  category: string;
  invoice_count: number;
  total_value: number;
}

export interface InvoiceStatisticsMonthlyTrend {
  month: string; // YYYY-MM
  invoice_count: number;
  total_value: number;
}

export interface InvoiceStatisticsRecentActivity {
  id: number;
  entity_type: string;
  entity_id: number;
  action: string;
  description: string;
  created_at: string;
}

export interface InvoiceStatisticsStatusCounts {
  missing_do: number;
  missing_custom_form: number;
  not_bank_reconciled: number;
}

export interface InvoiceStatisticsData {
  summary: InvoiceStatisticsSummary;
  status_distribution: Record<string, InvoiceStatisticsStatusBucket>;
  status_counts?: InvoiceStatisticsStatusCounts;
  top_vendors: InvoiceStatisticsTopVendor[];
  categories: InvoiceStatisticsCategory[];
  monthly_trends: InvoiceStatisticsMonthlyTrend[];
  recent_activities: InvoiceStatisticsRecentActivity[];
  filters_applied: {
    start_date: string | null;
    end_date: string | null;
    vendor_id: number | null;
    status: string | null;
    time_range: string | null;
  };
}

export interface InvoiceStatisticsResponse {
  success: boolean;
  data: InvoiceStatisticsData;
  message: string;
}

/**
 * Upload and process an invoice file with OCR (Legacy - uses multipart upload)
 * POST /invoices/upload
 *
 * Sends X-Organization-Id when a company is selected. Backend must pass
 * active_organization_id into process_invoice() so the created invoice has
 * organization_id set; otherwise GET /invoices/{id} with the same org returns 404.
 *
 * @deprecated Use uploadInvoiceViaS3() for new implementations
 */
export async function uploadInvoice(
  file: File,
  options?: { 
    auto_classify?: boolean;
    document_type?: DocumentType;
    document_sub_type?: string;
    direction?: DocumentDirection;
    project_id?: number;
  }
): Promise<UploadInvoiceResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const queryParams = new URLSearchParams();
  if (options?.auto_classify !== undefined) {
    queryParams.append('auto_classify', String(options.auto_classify));
  }
  if (options?.document_type) {
    queryParams.append('document_type', options.document_type);
  }
  if (options?.document_sub_type) {
    queryParams.append('document_sub_type', options.document_sub_type);
  }
  if (options?.direction) {
    queryParams.append('direction', options.direction);
  }
  if (options?.project_id !== undefined) {
    queryParams.append('project_id', String(options.project_id));
  }

  const url = `${BASE_URL}/invoices/upload${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeadersForFormData(),
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to upload invoice');
  }

  return response.json();
}

/**
 * Step 1: Create upload intent and get presigned S3 PUT URL
 * POST /invoices/upload-intent
 */
export async function createInvoiceUploadIntent(
  file: File,
  options?: {
    document_type?: DocumentType;
    direction?: DocumentDirection;
    project_id?: number;
  }
): Promise<UploadIntentResponse> {
  const body: UploadIntentRequest = {
    filename: file.name,
    content_type: getFileContentType(file),
    size_bytes: file.size,
    document_type: options?.document_type,
    direction: options?.direction,
    project_id: options?.project_id,
  };

  const response = await fetch(`${BASE_URL}/invoices/upload-intent`, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to create upload intent');
  }

  return response.json();
}

/**
 * Step 2: Upload file directly to S3 using presigned PUT URL
 */
export async function uploadFileToS3(
  uploadUrl: string,
  file: File,
  requiredHeaders?: Record<string, string>
): Promise<void> {
  const headers: Record<string, string> = {
    'Content-Type': getFileContentType(file),
    ...requiredHeaders,
  };

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers,
    body: file,
  });

  if (!response.ok) {
    throw new Error(`S3 upload failed: ${response.status} ${response.statusText}`);
  }
}

/**
 * Step 3: Confirm upload and trigger OCR processing
 * POST /invoices/{invoice_id}/confirm-upload
 */
export async function confirmInvoiceUpload(
  invoiceId: number,
  options?: { auto_classify?: boolean }
): Promise<ConfirmUploadResponse> {
  const queryParams = new URLSearchParams();
  if (options?.auto_classify !== undefined) {
    queryParams.append('auto_classify', String(options.auto_classify));
  }

  const url = `${BASE_URL}/invoices/${invoiceId}/confirm-upload${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to confirm upload');
  }

  return response.json();
}

/**
 * Upload and process an invoice using S3 presigned URLs (recommended)
 * 
 * This is a convenience function that combines the 3-step S3 upload flow:
 * 1. Create upload intent (get presigned PUT URL)
 * 2. Upload file directly to S3
 * 3. Confirm upload and trigger OCR processing
 */
export async function uploadInvoiceViaS3(
  file: File,
  options?: {
    auto_classify?: boolean;
    document_type?: DocumentType;
    direction?: DocumentDirection;
    project_id?: number;
  }
): Promise<ConfirmUploadResponse> {
  // Step 1: Create upload intent
  const intentResponse = await createInvoiceUploadIntent(file, options);
  const { document_id, upload_url, required_headers } = intentResponse.data;

  // Step 2: Upload to S3
  await uploadFileToS3(upload_url, file, required_headers);

  // Step 3: Confirm and process
  return confirmInvoiceUpload(document_id, options);
}

/**
 * List all invoices for the current user with pagination and filters
 * GET /invoices
 */
export async function listInvoices(
  params?: ListInvoicesParams
): Promise<ListInvoicesResponse> {
  const queryParams = new URLSearchParams();

  if (params?.page !== undefined) {
    queryParams.append('page', params.page.toString());
  }
  if (params?.page_size !== undefined) {
    queryParams.append('page_size', params.page_size.toString());
  }
  if (params?.sort_by) {
    queryParams.append('sort_by', params.sort_by);
  }
  if (params?.sort_order) {
    queryParams.append('sort_order', params.sort_order);
  }
  if (params?.search) {
    queryParams.append('search', params.search);
  }
  if (params?.status && params.status.length > 0) {
    params.status.forEach((s) => queryParams.append('status', s));
  }
  if (params?.direction && params.direction.length > 0) {
    params.direction.forEach((d) => queryParams.append('direction', d));
  }
  if (params?.vendor_id !== undefined) {
    queryParams.append('vendor_id', params.vendor_id.toString());
  }
  if (params?.vendor_name) {
    queryParams.append('vendor_name', params.vendor_name);
  }
  if (params?.currency) {
    queryParams.append('currency', params.currency);
  }
  if (params?.min_amount !== undefined) {
    queryParams.append('min_amount', params.min_amount.toString());
  }
  if (params?.max_amount !== undefined) {
    queryParams.append('max_amount', params.max_amount.toString());
  }
  if (params?.tag) {
    queryParams.append('tag', params.tag);
  }
  if (params?.start_date) {
    queryParams.append('start_date', params.start_date);
  }
  if (params?.end_date) {
    queryParams.append('end_date', params.end_date);
  }
  if (params?.date_range) {
    queryParams.append('date_range', params.date_range);
  }
  if (params?.month !== undefined) {
    queryParams.append('month', params.month.toString());
  }
  if (params?.year !== undefined) {
    queryParams.append('year', params.year.toString());
  }
  if (params?.missing_do !== undefined) {
    queryParams.append('missing_do', params.missing_do.toString());
  }
  if (params?.missing_po !== undefined) {
    queryParams.append('missing_po', params.missing_po.toString());
  }
  if (params?.missing_custom_form !== undefined) {
    queryParams.append('missing_custom_form', params.missing_custom_form.toString());
  }
  if (params?.needs_document_review) queryParams.append('needs_document_review', 'true');
  if (params?.missing_bill_of_lading !== undefined) {
    queryParams.append('missing_bill_of_lading', params.missing_bill_of_lading.toString());
  }
  if (params?.not_bank_reconciled !== undefined) {
    queryParams.append('not_bank_reconciled', params.not_bank_reconciled.toString());
  }
  if (params?.requires_wht_review !== undefined) {
    queryParams.append('requires_wht_review', params.requires_wht_review.toString());
  }
  if (params?.requires_k1_review !== undefined) {
    queryParams.append('requires_k1_review', params.requires_k1_review.toString());
  }
  if (params?.requires_sst_review !== undefined) {
    queryParams.append('requires_sst_review', params.requires_sst_review.toString());
  }
  if (params?.requires_einvoice_review !== undefined) {
    queryParams.append('requires_einvoice_review', params.requires_einvoice_review.toString());
  }
  if (params?.project_id !== undefined) {
    queryParams.append('project_id', params.project_id.toString());
  }

  const url = `${BASE_URL}/invoices${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to list invoices');
  }

  return response.json();
}

/**
 * Download the original invoice file for preview/download
 * GET /invoices/{invoice_id}/file
 */
export async function downloadInvoiceFile(invoiceId: number): Promise<InvoiceFileDownload> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/file`, {
    method: 'GET',
    headers: getScopedHeadersForFormData(),
  });

  if (!response.ok) {
    // Try to parse JSON error if available
    let message = response.statusText;
    try {
      const err = await response.json();
      message = err.message || err.error || message;
    } catch {
      // ignore JSON parse errors for non-JSON bodies
    }
    throw new Error(message || 'Failed to download invoice file');
  }

  const blob = await response.blob();
  const contentType = response.headers.get('Content-Type');
  const disposition = response.headers.get('Content-Disposition');
  let filename: string | null = null;

  if (disposition) {
    const match = disposition.match(/filename="?([^"]+)"?/i);
    if (match && match[1]) {
      filename = match[1];
    }
  }

  return { blob, contentType, filename };
}

/**
 * Get detailed invoice information including line items
 * GET /invoices/{invoice_id}
 */
export async function getInvoice(invoiceId: number): Promise<GetInvoiceResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}`, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to get invoice');
  }

  return response.json();
}

/**
 * Validate an invoice and run full server-side checks
 * POST /invoices/{invoice_id}/validate
 */
export async function validateInvoice(invoiceId: number): Promise<ValidateInvoiceResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/validate`, {
    method: 'POST',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to validate invoice');
  }

  return response.json();
}

/**
 * Verify invoice subtotals - get server-side verification of invoice header totals vs line items
 * GET /invoices/{invoice_id}/verification
 */
export async function verifyInvoice(invoiceId: number): Promise<VerifyInvoiceResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/verification`, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to verify invoice');
  }

  return response.json();
}

/**
 * Mark invoice compliance as passed after manual review
 * POST /invoices/{invoice_id}/compliance-checks/mark-pass
 */
export async function markInvoiceCompliancePass(
  invoiceId: number,
  data: ManualCompliancePassRequest = {}
): Promise<ManualCompliancePassResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/compliance-checks/mark-pass`, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to approve compliance manually');
  }

  return response.json();
}

/**
 * Update invoice information
 * PUT /invoices/{invoice_id}
 */
export async function updateInvoice(
  invoiceId: number,
  data: UpdateInvoiceRequest
): Promise<UpdateInvoiceResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}`, {
    method: 'PUT',
    headers: getScopedHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to update invoice');
  }

  return response.json();
}

export interface ReclassifyAllInvoiceLinesResponse {
  success: boolean;
  data: {
    invoice_id: number;
    total_lines: number;
    reclassified: number;
  };
  message: string;
}

/** Update only the current party's protected remark column. */
export async function updateInvoicePartyRemark(
  invoiceId: number,
  owner: PartyRemarkOwner,
  remarks: string
): Promise<UpdatePartyRemarkResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/remarks/${owner}`, {
    method: 'PUT',
    headers: getScopedHeaders(),
    body: JSON.stringify({ remarks }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.detail || error.error || 'Failed to update remark');
  }

  return response.json();
}

/**
 * Record a payment for an invoice
 * POST /invoices/{invoice_id}/payments
 */
export async function addPayment(
  invoiceId: number,
  data: AddPaymentRequest
): Promise<AddPaymentResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/payments`, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(data),
  });

  if (response.status === 404) {
    throw new Error('Invoice not found');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to record payment');
  }

  return response.json();
}

/**
 * Delete an invoice and its associated file
 * DELETE /invoices/{invoice_id}
 */
export async function deleteInvoice(invoiceId: number): Promise<DeleteInvoiceResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}`, {
    method: 'DELETE',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to delete invoice');
  }

  return response.json();
}

/**
 * Bulk delete multiple invoices (hard delete)
 * POST /invoices/delete-bulk
 */
export async function bulkDeleteInvoices(
  invoiceIds: number[]
): Promise<BulkDeleteInvoicesResponse> {
  const body: BulkDeleteInvoicesRequest = { invoice_ids: invoiceIds };

  const response = await fetch(`${BASE_URL}/invoices/delete-bulk`, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to delete invoices');
  }

  return response.json();
}

/**
 * Add a line item to an invoice
 * POST /invoices/{invoice_id}/lines
 */
export async function addLineItem(
  invoiceId: number,
  data: AddLineItemRequest
): Promise<AddLineItemResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/lines`, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to add line item');
  }

  return response.json();
}

/**
 * Update an existing line item
 * PUT /invoices/{invoice_id}/lines/{line_id}
 */
export async function updateLineItem(
  invoiceId: number,
  lineId: number,
  data: UpdateLineItemRequest
): Promise<UpdateLineItemResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/lines/${lineId}`, {
    method: 'PUT',
    headers: getScopedHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to update line item');
  }

  return response.json();
}

/**
 * Delete a line item from an invoice
 * DELETE /invoices/{invoice_id}/lines/{line_id}
 */
export async function deleteLineItem(
  invoiceId: number,
  lineId: number
): Promise<DeleteLineItemResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/lines/${lineId}`, {
    method: 'DELETE',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to delete line item');
  }

  return response.json();
}

/**
 * Reclassify every line on an invoice against the active chart of accounts.
 * POST /invoices/{invoice_id}/reclassify-all
 */
export async function reclassifyAllInvoiceLines(
  invoiceId: number
): Promise<ReclassifyAllInvoiceLinesResponse> {
  const response = await fetch(`${BASE_URL}/invoices/${invoiceId}/reclassify-all`, {
    method: 'POST',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to auto-assign account codes');
  }

  return response.json();
}


/**
 * Upload multiple invoice files using S3 presigned URLs
 * 
 * This uses the 3-step S3 upload flow:
 * 1. POST /invoices/batch-upload - Get presigned URLs for all files
 * 2. PUT each file to S3 using the presigned URLs
 * 3. POST /invoices/batch-confirm - Confirm uploads and start processing
 */
export async function batchUploadInvoices(
  files: File[],
  options?: {
    auto_classify?: boolean;
    remark?: string;
    document_type?: DocumentType;
    document_sub_type?: string;
    direction?: DocumentDirection;
    project_id?: number;
  }
): Promise<BatchUploadResponse> {
  // Step 1: Get presigned URLs for all files
  const filesMetadata = files.map(f => ({
    filename: f.name,
    content_type: getFileContentType(f),
    size_bytes: f.size,
    direction: options?.direction,
    project_id: options?.project_id,
  }));

  const queryParams = new URLSearchParams();
  if (options?.auto_classify !== undefined) {
    queryParams.append('auto_classify', String(options.auto_classify));
  }
  if (options?.remark) {
    queryParams.append('remark', options.remark);
  }
  if (options?.document_type) {
    queryParams.append('document_type', options.document_type);
  }
  if (options?.document_sub_type) {
    queryParams.append('document_sub_type', options.document_sub_type);
  }

  const intentUrl = `${BASE_URL}/invoices/batch-upload${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const intentResponse = await fetch(intentUrl, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify({ files: filesMetadata }),
  });

  if (!intentResponse.ok) {
    const error = await intentResponse.json().catch(() => ({ error: intentResponse.statusText }));
    throw new Error(error.message || error.error || 'Failed to create batch upload intent');
  }

  const intentData: BatchUploadIntentResponse = await intentResponse.json();
  const { items, auto_classify, remark } = intentData.data;

  // Step 2: Upload all files to S3 in parallel
  await Promise.all(
    items.map((item, index) =>
      uploadFileToS3(item.upload_url, files[index], { 'Content-Type': getFileContentType(files[index]) })
    )
  );

  // Step 3: Confirm all uploads and start processing
  const confirmUrl = `${BASE_URL}/invoices/batch-confirm${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const confirmResponse = await fetch(confirmUrl, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify({ document_ids: items.map(item => item.document_id) }),
  });

  if (!confirmResponse.ok) {
    const error = await confirmResponse.json().catch(() => ({ error: confirmResponse.statusText }));
    throw new Error(error.message || error.error || 'Failed to confirm batch upload');
  }

  return confirmResponse.json();
}

/**
 * Upload a single invoice file using backend multipart streaming (no S3 direct PUT from browser)
 * POST /invoices/upload-multipart
 *
 * This endpoint accepts a single file and returns a job ID for async processing.
 * Use this for sequential uploads to avoid 413 Payload Too Large errors.
 */
export async function uploadInvoiceMultipart(
  file: File,
  options?: {
    auto_classify?: boolean;
    remark?: string;
    document_type?: DocumentType;
    document_sub_type?: string;
    compile_batch?: boolean;
    direction?: DocumentDirection;
    project_id?: number;
    upload_selection_id?: string;
  }
): Promise<BatchUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const queryParams = new URLSearchParams();
  if (options?.upload_selection_id) queryParams.set("upload_selection_id", options.upload_selection_id);
  if (options?.auto_classify !== undefined) {
    queryParams.append('auto_classify', String(options.auto_classify));
  }
  if (options?.remark) {
    queryParams.append('remark', options.remark);
  }
  if (options?.document_type) {
    queryParams.append('document_type', options.document_type);
  }
  if (options?.document_sub_type) {
    queryParams.append('document_sub_type', options.document_sub_type);
  }
  if (options?.compile_batch !== undefined) {
    queryParams.append('compile_batch', String(options.compile_batch));
  }
  if (options?.direction) {
    queryParams.append('direction', options.direction);
  }
  if (options?.project_id !== undefined) {
    queryParams.append('project_id', String(options.project_id));
  }

  const url = `${BASE_URL}/invoices/upload-multipart${
    queryParams.toString() ? `?${queryParams.toString()}` : ''
  }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeadersForFormData(),
    body: formData,
  });

  // Accept both 200 (sync) and 202 (async) responses
  if (!response.ok && response.status !== 202) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to upload invoice');
  }

  const payload = await response.json();
  if (payload.data?.job_id && !payload.data.jobs) {
    payload.data = { ...payload.data, jobs: [payload.data], total_files: 1 };
  }
  return payload;
}

/**
 * Upload multiple invoice files using backend multipart streaming (no S3 direct PUT from browser)
 * POST /invoices/batch-upload-multipart
 *
 * This is useful for local dev when S3 CORS is not configured, or when you want the backend to handle S3 upload.
 * 
 * Note: If you encounter 413 Payload Too Large errors, use uploadInvoiceMultipart() sequentially instead.
 */
export async function batchUploadInvoicesMultipart(
  files: File[],
  options?: {
    auto_classify?: boolean;
    remark?: string;
    document_type?: DocumentType;
    document_sub_type?: string;
    compile_batch?: boolean;
    direction?: DocumentDirection;
    project_id?: number;
    upload_selection_id?: string;
  }
): Promise<BatchUploadResponse> {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });

  const queryParams = new URLSearchParams();
  if (options?.upload_selection_id) queryParams.set("upload_selection_id", options.upload_selection_id);
  if (options?.auto_classify !== undefined) {
    queryParams.append('auto_classify', String(options.auto_classify));
  }
  if (options?.remark) {
    queryParams.append('remark', options.remark);
  }
  if (options?.document_type) {
    queryParams.append('document_type', options.document_type);
  }
  if (options?.document_sub_type) {
    queryParams.append('document_sub_type', options.document_sub_type);
  }
  if (options?.compile_batch !== undefined) {
    queryParams.append('compile_batch', String(options.compile_batch));
  }
  if (options?.direction) {
    queryParams.append('direction', options.direction);
  }
  if (options?.project_id !== undefined) {
    queryParams.append('project_id', String(options.project_id));
  }

  const url = `${BASE_URL}/invoices/batch-upload-multipart${
    queryParams.toString() ? `?${queryParams.toString()}` : ''
  }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeadersForFormData(),
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    const errorMessage = error.message || error.error || 'Failed to upload invoices';
    // Include status code in error for better error handling
    const errorWithStatus = new Error(errorMessage);
    (errorWithStatus as any).status = response.status;
    throw errorWithStatus;
  }

  return response.json();
}

/**
 * Upload multiple supporting documents using multipart form data
 * POST /documents/batch-upload-multipart
 * 
 * This endpoint allows per-file document_type selection and optional direction.
 * Returns job IDs immediately (202 Accepted) for async processing.
 * Documents are processed in background and stored as-is (no invoice rows created).
 */
export async function batchUploadSupportingDocuments(
  files: File[],
  fileMetadata: Array<{
    document_type: DocumentType;
    direction?: DocumentDirection;
    invoice_number?: string;
  }>,
  options?: {
    remark?: string;
  }
): Promise<BatchUploadResponse> {
  if (files.length !== fileMetadata.length) {
    throw new Error('Number of files must match number of metadata entries');
  }

  const formData = new FormData();
  files.forEach((file, index) => {
    formData.append('files', file);
    formData.append('document_types', fileMetadata[index].document_type);
    formData.append('directions', fileMetadata[index].direction || '');
    formData.append('invoice_numbers', fileMetadata[index].invoice_number || '');
  });

  const queryParams = new URLSearchParams();
  if (options?.remark) {
    queryParams.append('remark', options.remark);
  }

  const url = `${BASE_URL}/documents/batch-upload-multipart${
    queryParams.toString() ? `?${queryParams.toString()}` : ''
  }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeadersForFormData(),
    body: formData,
  });

  // Accept both 200 (sync) and 202 (async) responses
  if (!response.ok && response.status !== 202) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to upload supporting documents');
  }

  return response.json();
}

/**
 * Get the status of a single document batch job
 * GET /documents/batch-jobs/{job_id}
 */
export async function getDocumentBatchJobStatus(jobId: string): Promise<GetBatchJobResponse> {
  try {
    const response = await fetch(`${BASE_URL}/documents/batch-jobs/${jobId}`, {
      method: 'GET',
      headers: getScopedHeaders(),
    });

    // Try to parse json (even for non-2xx)
    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const msg =
        payload?.message ||
        payload?.error ||
        payload?.detail ||
        response.statusText ||
        'Failed to get document batch job status';
      return { success: false, error: { message: msg } };
    }

    return { success: true, data: payload };
  } catch (error) {
    return {
      success: false,
      error: {
        message: error instanceof Error ? error.message : 'Failed to get document batch job status',
      },
    };
  }
}

/**
 * Bulk verify invoice subtotals (list view helper)
 * GET /invoices/verification?invoice_ids=...
 */
export async function bulkVerifyInvoices(
  invoiceIds: number[]
): Promise<BulkVerifyInvoicesResponse> {
  const queryParams = new URLSearchParams();
  invoiceIds.forEach((id) => queryParams.append('invoice_ids', id.toString()));

  const url = `${BASE_URL}/invoices/verification?${queryParams.toString() ? queryParams.toString() : ''
    }`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to verify invoices');
  }

  return response.json();
}

/**
 * Export selected invoices to CSV or XLS
 * POST /invoices/export
 * @param invoiceIds - Array of invoice IDs to export
 * @param template - Template format: 'default', 'xero_bill', 'xero_sales', or 'autocount'
 */
export async function exportInvoicesCsv(
  invoiceIds: number[],
  template: 'default' | 'xero_bill' | 'xero_sales' | 'autocount' = 'default'
): Promise<ExportInvoicesCsvResponse> {
  const body: ExportInvoicesRequest = { 
    invoice_ids: invoiceIds,
  };

  // Add template as query parameter if specified
  const queryParams = new URLSearchParams();
  if (template && template !== 'default') {
    queryParams.append('template', template);
  }

  const url = `${BASE_URL}/invoices/export${
    queryParams.toString() ? `?${queryParams.toString()}` : ''
  }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to export invoices');
  }

  const blob = await response.blob();
  const contentType = response.headers.get('Content-Type');
  const disposition = response.headers.get('Content-Disposition');
  let filename: string | null = null;

  if (disposition) {
    const match = disposition.match(/filename="?([^"]+)"?/i);
    if (match && match[1]) {
      filename = match[1];
    }
  }

  return { blob, contentType, filename };
}

/**
 * Download original invoice files for selected invoices (ZIP)
 * POST /invoices/download
 */
export async function downloadInvoicesZip(
  invoiceIds: number[]
): Promise<DownloadInvoicesZipResponse> {
  const body: ExportInvoicesRequest = { invoice_ids: invoiceIds };

  const response = await fetch(`${BASE_URL}/invoices/download`, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to download invoice files');
  }

  const blob = await response.blob();
  const contentType = response.headers.get('Content-Type');
  const disposition = response.headers.get('Content-Disposition');
  let filename: string | null = null;

  if (disposition) {
    const match = disposition.match(/filename="?([^"]+)"?/i);
    if (match && match[1]) {
      filename = match[1];
    }
  }

  return { blob, contentType, filename };
}

/**
 * Check for duplicate invoice by invoice_no and vendor
 * GET /invoices/check-duplicate
 */
export async function checkDuplicateInvoice(
  params: CheckDuplicateInvoiceParams
): Promise<CheckDuplicateInvoiceResponse> {
  const queryParams = new URLSearchParams();
  queryParams.append('invoice_no', params.invoice_no);
  if (params.vendor_id !== undefined) {
    queryParams.append('vendor_id', params.vendor_id.toString());
  } else if (params.vendor_name) {
    queryParams.append('vendor_name', params.vendor_name);
  }

  const url = `${BASE_URL}/invoices/check-duplicate?${queryParams.toString()}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to check duplicate invoice');
  }

  return response.json();
}

/**
 * Get aggregate invoice statistics
 * GET /invoices/statistics
 */
export async function getInvoiceStatistics(
  filters?: InvoiceStatisticsFilters
): Promise<InvoiceStatisticsResponse> {
  const queryParams = new URLSearchParams();
  if (filters?.start_date) {
    queryParams.append('start_date', filters.start_date);
  }
  if (filters?.end_date) {
    queryParams.append('end_date', filters.end_date);
  }
  if (filters?.vendor_id !== undefined) {
    queryParams.append('vendor_id', filters.vendor_id.toString());
  }
  if (filters?.status) {
    queryParams.append('status', filters.status);
  }
  if (filters?.date_range) {
    queryParams.append('date_range', filters.date_range);
  }

  const url = `${BASE_URL}/invoices/statistics${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to get invoice statistics');
  }

  return response.json();
}

/**
 * Get the status of a single batch job
 * GET /invoices/batch-jobs/{job_id}
 */
export async function getBatchJobStatus(jobId: string): Promise<GetBatchJobResponse> {
  try {
    const response = await fetch(`${BASE_URL}/invoices/batch-jobs/${jobId}`, {
      method: 'GET',
      headers: getScopedHeaders(),
    });

    // Try to parse json (even for non-2xx)
    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const msg =
        payload?.message ||
        payload?.error ||
        payload?.detail ||
        response.statusText ||
        'Failed to get batch job status';

      return { success: false, error: { message: msg, status: response.status } };
    }

    return { success: true, data: payload as { data: BatchJobStatusData } };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    return { success: false, error: { message: msg } };
  }
}

/**
 * List batch jobs for the current user
 * GET /invoices/batch-jobs
 */
export async function listBatchJobs(params?: ListBatchJobsParams): Promise<ListBatchJobsResponse> {
  const queryParams = new URLSearchParams();
  if (params?.job_ids && params.job_ids.length > 0) {
    params.job_ids.forEach((jobId) => {
      queryParams.append('job_ids', jobId);
    });
  }

  const url = `${BASE_URL}/invoices/batch-jobs${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to list batch jobs');
  }

  return response.json();
}

// Multi-Page Invoice Upload Types
export interface UploadGroupResponse {
  success: boolean;
  data: {
    group_id: string;
    page_number: number;
    total_files: number;
    page_numbers: number[];
  };
  message: string;
}

export interface GroupStatusFile {
  file_path: string;
  page_number: number;
  file_type: string;
  uploaded_at: string;
}

export interface GroupStatusData {
  group_id: string;
  user_id: number;
  total_files: number;
  page_numbers: number[];
  created_at: string;
  expires_at: string;
  files: GroupStatusFile[];
}

export interface GetGroupStatusResponse {
  success: boolean;
  data: GroupStatusData;
  message: string;
}

export interface CompleteGroupResponse {
  success: boolean;
  data: Invoice;
  message: string;
}

// Async processing response types
export interface AsyncMultiPageJobResponse {
  success: boolean;
  data: {
    job_id: string;
    group_id: string;
    total_files: number;
    page_numbers: number[];
  };
  message: string;
}

/**
 * Type guard to check if a response is an async job response
 */
export function isAsyncJobResponse(
  response: UploadInvoiceResponse | AsyncMultiPageJobResponse
): response is AsyncMultiPageJobResponse {
  return (
    'data' in response &&
    typeof response.data === 'object' &&
    response.data !== null &&
    'job_id' in response.data
  );
}

/**
 * Type guard to check if a complete group response is async
 */
export function isAsyncCompleteResponse(
  response: CompleteGroupResponse | AsyncMultiPageJobResponse
): response is AsyncMultiPageJobResponse {
  return (
    'data' in response &&
    typeof response.data === 'object' &&
    response.data !== null &&
    'job_id' in response.data
  );
}

export interface CancelGroupResponse {
  success: boolean;
  data: {
    group_id: string;
  };
  message: string;
}

/**
 * Upload multiple images for a single invoice in one request
 * POST /invoices/upload-multi
 * 
 * @param files - Array of image files to upload (at least 2 required)
 * @param options - Upload options
 * @param options.page_numbers - Optional array of page numbers for each file
 * @param options.auto_classify - If true, classify invoice lines against chart of accounts
 * @param options.async_process - If true, process asynchronously and return job_id immediately
 * @returns UploadInvoiceResponse (sync) or AsyncMultiPageJobResponse (async)
 */
export async function uploadMultiPageInvoice(
  files: File[],
  options?: {
    page_numbers?: number[];
    auto_classify?: boolean;
    async_process?: boolean;
    document_type?: DocumentType;
  }
): Promise<UploadInvoiceResponse | AsyncMultiPageJobResponse> {
  if (files.length < 2) {
    throw new Error('At least 2 images are required for multi-page upload');
  }

  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });

  const queryParams = new URLSearchParams();
  if (options?.page_numbers && options.page_numbers.length > 0) {
    queryParams.append('page_numbers', options.page_numbers.join(','));
  }
  if (options?.auto_classify !== undefined) {
    queryParams.append('auto_classify', String(options.auto_classify));
  }
  if (options?.async_process !== undefined) {
    queryParams.append('async_process', String(options.async_process));
  }
  if (options?.document_type) {
    queryParams.append('document_type', options.document_type);
  }

  const url = `${BASE_URL}/invoices/upload-multi${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeadersForFormData(),
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to upload multi-page invoice');
  }

  return response.json();
}

/**
 * Group upload intent response
 */
interface GroupUploadIntentResponse {
  success: boolean;
  data: {
    group_id: string;
    page_number: number;
    upload_url: string;
    s3_key: string;
    s3_bucket: string;
    required_headers: Record<string, string>;
    expires_in: number;
    total_files: number;
    page_numbers: number[];
  };
}

/**
 * Upload a single image to an invoice group using S3 presigned URL
 * 
 * This uses the 3-step S3 upload flow:
 * 1. POST /invoices/upload-group - Get presigned URL for this page
 * 2. PUT the file to S3 using the presigned URL
 * 3. POST /invoices/upload-group-confirm - Confirm the upload
 */
export async function uploadToGroup(
  file: File,
  pageNumber: number,
  options?: {
    group_id?: string;
  }
): Promise<UploadGroupResponse> {
  if (pageNumber < 1) {
    throw new Error('Page number must be >= 1');
  }

  // Step 1: Get presigned URL for this page
  const queryParams = new URLSearchParams();
  queryParams.append('page_number', pageNumber.toString());
  if (options?.group_id) {
    queryParams.append('group_id', options.group_id);
  }

  const intentUrl = `${BASE_URL}/invoices/upload-group?${queryParams.toString()}`;

  const intentResponse = await fetch(intentUrl, {
    method: 'POST',
    headers: getScopedHeaders(),
    body: JSON.stringify({
      filename: file.name,
      content_type: getFileContentType(file),
      size_bytes: file.size,
    }),
  });

  if (!intentResponse.ok) {
    const error = await intentResponse.json().catch(() => ({ error: intentResponse.statusText }));
    throw new Error(error.message || error.error || 'Failed to create group upload intent');
  }

  const intentData: GroupUploadIntentResponse = await intentResponse.json();
  const { group_id, upload_url, required_headers } = intentData.data;

  // Step 2: Upload file to S3
  await uploadFileToS3(upload_url, file, required_headers);

  // Step 3: Confirm the upload
  const confirmParams = new URLSearchParams();
  confirmParams.append('group_id', group_id);
  confirmParams.append('page_number', pageNumber.toString());

  const confirmResponse = await fetch(`${BASE_URL}/invoices/upload-group-confirm?${confirmParams.toString()}`, {
    method: 'POST',
    headers: getScopedHeaders(),
  });

  if (!confirmResponse.ok) {
    const error = await confirmResponse.json().catch(() => ({ error: confirmResponse.statusText }));
    throw new Error(error.message || error.error || 'Failed to confirm group upload');
  }

  return confirmResponse.json();
}

/**
 * Get the status of an invoice upload group
 * GET /invoices/group/{group_id}
 */
export async function getGroupStatus(groupId: string): Promise<GetGroupStatusResponse> {
  const response = await fetch(`${BASE_URL}/invoices/group/${groupId}`, {
    method: 'GET',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to get group status');
  }

  return response.json();
}

/**
 * Complete a multi-page invoice upload group
 * POST /invoices/group/{group_id}/complete
 * 
 * @param groupId - The group ID to complete
 * @param options - Completion options
 * @param options.auto_classify - If true, classify invoice lines against chart of accounts
 * @param options.async_process - If true, process asynchronously and return job_id immediately
 * @returns CompleteGroupResponse (sync) or AsyncMultiPageJobResponse (async)
 */
export async function completeGroup(
  groupId: string,
  options?: {
    auto_classify?: boolean;
    async_process?: boolean;
  }
): Promise<CompleteGroupResponse | AsyncMultiPageJobResponse> {
  const queryParams = new URLSearchParams();
  if (options?.auto_classify !== undefined) {
    queryParams.append('auto_classify', String(options.auto_classify));
  }
  if (options?.async_process !== undefined) {
    queryParams.append('async_process', String(options.async_process));
  }

  const url = `${BASE_URL}/invoices/group/${groupId}/complete${queryParams.toString() ? `?${queryParams.toString()}` : ''
    }`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to complete group');
  }

  return response.json();
}

/**
 * Cancel and cleanup an incomplete invoice upload group
 * DELETE /invoices/group/{group_id}
 */
export async function cancelGroup(groupId: string): Promise<CancelGroupResponse> {
  const response = await fetch(`${BASE_URL}/invoices/group/${groupId}`, {
    method: 'DELETE',
    headers: getScopedHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.message || error.error || 'Failed to cancel group');
  }

  return response.json();
}
