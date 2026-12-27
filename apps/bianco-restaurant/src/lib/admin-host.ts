// The admin can have its own address: admin.example.com, or bianco-admin.example.com beside bianco.example.com.
const prefix = /^admin\.|-admin(?=\.)/;
const { protocol, host, hostname } = window.location;

export const isAdminHost = prefix.test(hostname);

/** The public site that belongs to this admin. */
export const siteUrl = isAdminHost ? `${protocol}//${host.replace(prefix, '')}/` : '/';
