export const config = {
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  adminCredentials: {
    email: process.env.ADMIN_EMAIL || 'admin@nexora.pk',
    password: process.env.ADMIN_PASSWORD || 'Nexora123',
  },
  companyInfo: {
    name: 'Sunrise Ceramics',
    tagline: 'Earth, Fire & Quiet Form',
    email: 'hello@sunriseceramics.pk',
    phone: '+92 300 5550194',
    whatsapp: '923005550194',
    address: '42-C Gulberg III, MM Alam Road, Lahore, Pakistan',
    hours: 'Mon–Sat: 10:00 AM – 7:00 PM PKT',
  },
};
