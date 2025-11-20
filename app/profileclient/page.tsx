"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Sidebarclient from "../sidebarclient/page";
import { Pencil, User } from "lucide-react";

export default function ProfileClientPage() {
  const [isEditing, setIsEditing] = useState(false);

  // Mock data for the client's profile
  const [profile, setProfile] = useState({
    name: "Ana Clara",
    companyName: "Eventos Memoráveis Ltda.",
    bio: "Apaixonada por registrar momentos únicos. Organizo eventos e busco sempre os melhores fotógrafos para capturar a essência de cada ocasião.",
    email: "ana.clara@eventosmemoraveis.com",
    address: "Rua das Flores, 123",
    city: "São Paulo, SP",
    phone: "(11) 98765-4321",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setProfile((prevProfile) => ({
      ...prevProfile,
      [id]: value,
    }));
  };

  const handleSaveChanges = () => {
    // Aqui você normalmente enviaria os dados para sua API de backend
    console.log("Salvando perfil:", profile);
    setIsEditing(false);
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebarclient />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-center mb-8">
          <h1 className="text-3xl font-bold text-foreground">Meu Perfil</h1>
        </div>

        <Card className="max-w-3xl mx-auto">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Informações do Perfil</CardTitle>
                <CardDescription>Visualize e edite seus dados pessoais e de contato.</CardDescription>
              </div>
              {!isEditing && (
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                  <Pencil className="mr-2 h-4 w-4" /> Editar Perfil
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-6">
              <Avatar className="h-24 w-24">
                <AvatarFallback className="bg-muted">
                  <User className="h-12 w-12 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Label htmlFor="name">Nome Completo</Label>
                {isEditing ? (
                  <Input id="name" value={profile.name} onChange={handleInputChange} />
                ) : (
                  <p className="text-lg font-medium">{profile.name}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyName">Razão Social (Opcional)</Label>
              {isEditing ? (
                <Input id="companyName" value={profile.companyName} onChange={handleInputChange} />
              ) : (
                <p className="text-muted-foreground">{profile.companyName || "Não informado"}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Biografia</Label>
              {isEditing ? (
                <Textarea id="bio" value={profile.bio} onChange={handleInputChange} rows={4} />
              ) : (
                <p className="text-muted-foreground whitespace-pre-wrap">{profile.bio}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              {isEditing ? (
                <Input id="email" type="email" value={profile.email} onChange={handleInputChange} />
              ) : (
                <p className="text-muted-foreground">{profile.email}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="address">Endereço</Label>
                {isEditing ? (
                  <Input id="address" value={profile.address} onChange={handleInputChange} />
                ) : (
                  <p className="text-muted-foreground">{profile.address}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">Cidade</Label>
                {isEditing ? (
                  <Input id="city" value={profile.city} onChange={handleInputChange} />
                ) : (
                  <p className="text-muted-foreground">{profile.city}</p>
                )}
              </div>
            </div>

            {isEditing && (
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setIsEditing(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleSaveChanges}>
                  Salvar Alterações
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}