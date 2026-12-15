import type { NotificationType } from '../types'

/**
 * Default customer-notification templates. Placeholders:
 * {{name}} {{orderId}} {{total}} {{storeName}} {{trackingUrl}}
 * In Cloud-API mode, the matching *approved* Meta template name is used instead
 * (see cloudTemplateNames) because business-initiated messages need approved templates.
 */
export const DEFAULT_TEMPLATES: Record<NotificationType, string> = {
  order_confirmed:
    'Hello {{name}}!\nYour order {{orderId}} at {{storeName}} has been confirmed.\nThank you for shopping with us!\nWe will update you when your order is packed and shipped.\nTrack your order: {{trackingUrl}}',
  order_packed:
    'Hello {{name}}!\nGood news: your order {{orderId}} from {{storeName}} has been packed and will be shipped soon.\nTrack your order: {{trackingUrl}}',
  order_shipped:
    'Hello {{name}}!\nYour order {{orderId}} from {{storeName}} has been shipped and is on its way.\nTrack your order: {{trackingUrl}}',
  out_for_delivery:
    'Hello {{name}}!\nYour order {{orderId}} is out for delivery today. Please keep {{total}} ready if you chose Cash on Delivery.\n- {{storeName}}',
  order_delivered:
    'Hello {{name}}!\nYour order {{orderId}} has been delivered. We hope you love your new style!\nThank you for shopping at {{storeName}}.',
  order_cancelled:
    'Hello {{name}},\nYour order {{orderId}} at {{storeName}} has been cancelled. If this was unexpected, please reply to this message and we will help you.',
}

export const DEFAULT_CLOUD_TEMPLATE_NAMES: Record<NotificationType, string> = {
  order_confirmed: 'f2_order_confirmed',
  order_packed: 'f2_order_packed',
  order_shipped: 'f2_order_shipped',
  out_for_delivery: 'f2_out_for_delivery',
  order_delivered: 'f2_order_delivered',
  order_cancelled: 'f2_order_cancelled',
}

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  order_confirmed: 'Order Confirmed',
  order_packed: 'Order Packed',
  order_shipped: 'Order Shipped',
  out_for_delivery: 'Out for Delivery',
  order_delivered: 'Order Delivered',
  order_cancelled: 'Order Cancelled',
}
