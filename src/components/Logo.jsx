// Logo resmi OMI Cozy Kost (file asli, tidak diubah).
// variant="full"  : menampilkan gambar logo utuh.
// variant="compact": menampilkan gambar yang sama dalam bingkai yang hanya
//                    memotong area latar kosong di sekeliling logo agar terbaca
//                    pada navbar. Warna, bentuk, dan proporsi logo tetap asli.
export const LOGO_SRC = `${import.meta.env.BASE_URL}logo-omi-cozy-kost.jpeg`;

export default function Logo({ variant = 'compact', className = '' }) {
  if (variant === 'full') {
    return <img src={LOGO_SRC} alt="Logo OMI Cozy Kost" className={`logo-full ${className}`} width="1536" height="1024" />;
  }
  return (
    <span className={`logo-compact ${className}`}>
      <img src={LOGO_SRC} alt="Logo OMI Cozy Kost" />
    </span>
  );
}
