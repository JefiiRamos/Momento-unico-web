import { Users } from "lucide-react";
import Sidebar from "../sidebar/page";

export default function PerfilPage() {
  const fotos = [
    "https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?q=80&w=400",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400",
    "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?q=80&w=400",
    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=400",
  ];

  return (
    <div className="flex">
      
      <Sidebar />

      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground text-center">Meu Perfil</h1>

        {/* Card completo englobando tudo */}
        <div className="bg-white shadow-md rounded-3xl p-8flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50">

          {/* Sessão superior */}
          <div className="flex items-center gap-6 mb-8">

            {/* Ícone de perfil */}
            <div className="bg-primary/10 p-4 rounded-full">
              <Users className="h-10 w-10 text-primary" />
            </div>

            <div>
              <h2 className="text-2xl font-semibold">Seu Nome</h2>
              <p className="text-gray-500">
                Biografia curta sobre você, suas habilidades e seu foco de trabalho.
              </p>
            </div>
          </div>

          {/* Galeria */}
          <h3 className="text-xl font-semibold mb-4">Minhas Fotos</h3>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {fotos.map((foto, index) => (
              <img
                key={index}
                src={foto}
                className="rounded-2xl object-cover w-full h-32 cursor-pointer hover:opacity-80 transition"
              />
            ))}
          </div>

        </div>
      </main>
    </div>
  );
}
