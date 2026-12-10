export interface BookingRequest {
  id: number;
  customer_id?: number;
  customer_name: string;
  vendor_id?: number;
  service_id: number;
  service_name: string;
  status: BookingRequestStatus;
  event_date?: string;
  booking_date?: string;
  number_of_persons?: number;
  persons?: number;
  price_per_person?: number;
  quoted_price?: number;
  total_amount?: number;
  notes?: string;
  message?: string;
  quote_notes?: string;
  vendor_done?: boolean;
  customer_done?: boolean;
  created_at: string;
  updated_at: string;
}

export type BookingRequestStatus = 
  | 'quote_requested'
  | 'quote_sent'
  | 'confirmed'
  | 'vendor_done'
  | 'customer_done'
  | 'completed'
  | 'rejected';

export interface VendorStats {
  inquiries: number;
  acceptance_rate: string;
  avg_rating: number;
  earnings: number;
}
