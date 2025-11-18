"use client"

import { Button } from "@/components/ui/button"
import { Camera } from 'lucide-react'
import Link from "next/link"

export function LandingNav() {
  return (
    <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Camera className="w-6 h-6 text-primary" />
          <span className="font-bold text-xl">Momento Único</span>
        </Link>
        
        <div className="hidden md:flex items-center gap-8">
          <Link href="#features" className="text-sm font-medium hover:text-primary transition-colors">
            Recursos
          </Link>
          <Link href="#how-it-works" className="text-sm font-medium hover:text-primary transition-colors">
            Como Funciona
          </Link>
          <Link href="#testimonials" className="text-sm font-medium hover:text-primary transition-colors">
            Depoimentos
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/sigin">
            <Button variant="ghost" size="sm">
              Login
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm" className="font-semibold">
              Começar Grátis
            </Button>
          </Link>
        </div>
      </div>
    </nav>
  )
}
