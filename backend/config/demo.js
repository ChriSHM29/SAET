const isDemoReadOnly = () => String(process.env.APP_DEMO_READ_ONLY).toLowerCase() === 'true';

module.exports = { isDemoReadOnly };
