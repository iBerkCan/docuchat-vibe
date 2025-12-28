interface NavbarProps {
  logoText?: string;
}

export default function Navbar({ logoText = 'DocuChat' }: NavbarProps) {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-white/5 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center font-bold text-sm">
            DC
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            {logoText}
          </span>
        </div>
        <button className="px-6 py-2 rounded-full border border-white/20 hover:border-white/40 hover:bg-white/5 transition-all duration-300 font-medium">
          Giriş Yap
        </button>
      </div>
    </nav>
  );
}
