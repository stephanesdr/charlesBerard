export default function StudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // `data-studio-root` exclut le Studio du thème sombre du site (voir globals.css).
  return (
    <div data-studio-root className="h-dvh overflow-hidden">
      {children}
    </div>
  );
}
