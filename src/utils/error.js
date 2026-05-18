/**
 * Helper to parse and extract human-readable error messages from Frappe responses.
 */
export const getFrappeError = (data, defaultMsg = 'Something went wrong') => {
  if (!data) return defaultMsg;
  
  // 1. Try parsing _server_messages (Frappe's double-serialized throw array)
  if (data._server_messages) {
    try {
      const messages = JSON.parse(data._server_messages);
      if (Array.isArray(messages) && messages.length > 0) {
        const parsed = typeof messages[0] === 'string' ? JSON.parse(messages[0]) : messages[0];
        if (parsed && parsed.message) {
          return parsed.message;
        }
      }
    } catch (e) {
      console.warn("Failed to parse _server_messages", e);
    }
  }
  
  // 2. Try raw exception message
  if (data.exception) {
    // Strip exception prefix e.g., "frappe.exceptions.ValidationError: "
    const parts = data.exception.split(':');
    if (parts.length > 1) {
      return parts.slice(1).join(':').trim();
    }
    return data.exception;
  }
  
  // 3. Try standard message attribute
  if (data.message) {
    return typeof data.message === 'string' ? data.message : JSON.stringify(data.message);
  }
  
  return defaultMsg;
};
