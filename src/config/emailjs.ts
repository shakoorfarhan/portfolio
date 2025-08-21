// EmailJS configuration
export const EMAILJS_CONFIG = {
  // Replace these with your actual EmailJS credentials
  SERVICE_ID: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || 'your_service_id',
  TEMPLATE_ID: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || 'your_template_id',
  PUBLIC_KEY: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || 'your_public_key',
};

// Check if EmailJS is properly configured
export const isEmailJSConfigured = () => {
  // Only check configuration on the client side
  if (typeof window === 'undefined') return false;
  
  return EMAILJS_CONFIG.SERVICE_ID !== 'your_service_id' && 
         EMAILJS_CONFIG.TEMPLATE_ID !== 'your_template_id' && 
         EMAILJS_CONFIG.PUBLIC_KEY !== 'your_public_key';
};
