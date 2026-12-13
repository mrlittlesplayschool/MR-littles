// window.MRL_CONFIG lets a deploy point the page at another API without a code change
export const API_URL = ((window.MRL_CONFIG || {}).apiUrl || 'https://mr-littles-api-production.up.railway.app/api').replace(/\/$/, '');
export const WHATSAPP = '919360825032';
export const ENQUIRY_TIMEOUT_MS = 12000;
export const CLASSES_START = new Date(2027, 0, 6);

// Google Analytics 4 measurement ID (G-XXXXXXX). Empty keeps every event on the page only.
export const ANALYTICS_ID = '';

// Form pill index → the program value the dashboard already stores
export const PROGRAMS = ['Little Explorers', 'Little Juniors', 'Little Seniors', 'DayCare'];
