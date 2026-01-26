"use client";

// Força renderização dinâmica para evitar erros durante o build
export const dynamic = 'force-dynamic'

import { useState, useEffect, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Sidebarclient from "../sidebarclient/page";
import { Pencil, User, Camera, Mail, Phone, MapPin, Building2, Globe, Calendar, Briefcase, CheckCircle2, FileText, Upload, AlertTriangle } from "lucide-react";
import { toast } from "react-toastify";
import { ToastContainer } from "react-toastify";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";

interface ProfileData {
  id?: number;
  name: string;
  companyName: string;
  bio: string;
  email: string;
  address: string;
  city: string;
  state?: string;
  zipCode?: string;
  phone: string;
  avatar?: string;
  website?: string;
  createdAt?: string;
  stats?: {
    totalWorks: number;
    completedWorks: number;
    totalInvoices: number;
  };
}

function ProfileClientContent() {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Estado inicial do perfil
  const [profile, setProfile] = useState<ProfileData>({
    name: "",
    companyName: "",
    bio: "",
    email: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    phone: "",
    avatar: "",
    website: "",
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [loadingCEP, setLoadingCEP] = useState(false);

  // Verificar se o perfil está completo
  const isProfileComplete = () => {
    return !!(
      profile.name &&
      profile.email &&
      profile.phone &&
      profile.address &&
      profile.city &&
      profile.state &&
      profile.zipCode
    );
  };

  // Carregar dados do perfil do banco
  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/profile/client');
      
      if (!res.ok) {
        throw new Error('Erro ao carregar perfil');
      }

      const data = await res.json();
      setProfile({
        id: data.id,
        name: data.name || '',
        companyName: data.companyName || '',
        bio: data.bio || '',
        email: data.email || '',
        address: data.address || '',
        city: data.city || '',
        state: data.state || '',
        zipCode: data.zipCode || '',
        phone: data.phone || '',
        avatar: data.avatar || '',
        website: data.website || '',
        createdAt: data.createdAt,
        stats: data.stats || {
          totalWorks: 0,
          completedWorks: 0,
          totalInvoices: 0,
        },
      });
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
      toast.error('Erro ao carregar dados do perfil');
    } finally {
      setLoading(false);
    }
  };

  // Função para formatar telefone com máscara
  const formatPhone = (value: string) => {
    // Remove tudo que não é número
    const numbers = value.replace(/\D/g, '');
    
    // Limita a 11 dígitos (DDD + 9 dígitos)
    const limited = numbers.slice(0, 11);
    
    // Aplica máscara: (00) 00000-0000 ou (00) 0000-0000
    if (limited.length <= 10) {
      // Telefone fixo: (00) 0000-0000
      return limited.replace(/(\d{2})(\d{4})(\d{0,4})/, (match, p1, p2, p3) => {
        if (p3) return `(${p1}) ${p2}-${p3}`;
        if (p2) return `(${p1}) ${p2}`;
        if (p1) return `(${p1}`;
        return limited;
      });
    } else {
      // Celular: (00) 00000-0000
      return limited.replace(/(\d{2})(\d{5})(\d{0,4})/, (match, p1, p2, p3) => {
        if (p3) return `(${p1}) ${p2}-${p3}`;
        if (p2) return `(${p1}) ${p2}`;
        if (p1) return `(${p1}`;
        return limited;
      });
    }
  };

  // Função para formatar CEP com máscara
  const formatCEP = (value: string) => {
    // Remove tudo que não é número
    const numbers = value.replace(/\D/g, '');
    
    // Limita a 8 dígitos
    const limited = numbers.slice(0, 8);
    
    // Aplica máscara: 00000-000
    return limited.replace(/(\d{5})(\d{0,3})/, (match, p1, p2) => {
      if (p2) return `${p1}-${p2}`;
      return limited;
    });
  };

  // Função para buscar endereço pelo CEP
  const fetchAddressByCEP = async (cep: string) => {
    // Remove formatação do CEP
    const cleanCEP = cep.replace(/\D/g, '');
    
    // Verifica se tem 8 dígitos
    if (cleanCEP.length !== 8) {
      return;
    }

    try {
      setLoadingCEP(true);
      const response = await fetch(`https://viacep.com.br/ws/${cleanCEP}/json/`);
      const data = await response.json();

      if (data.erro) {
        toast.error('CEP não encontrado');
        return;
      }

      // Preencher os campos automaticamente
      setProfile((prevProfile) => ({
        ...prevProfile,
        address: data.logradouro || prevProfile.address,
        city: data.localidade || prevProfile.city,
        state: data.uf || prevProfile.state,
        zipCode: formatCEP(cleanCEP),
      }));

      if (data.logradouro) {
        toast.success('Endereço encontrado!');
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
      toast.error('Erro ao buscar endereço. Tente novamente.');
    } finally {
      setLoadingCEP(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    
    // Aplicar máscara para campos específicos
    if (id === 'phone') {
      const formatted = formatPhone(value);
      setProfile((prevProfile) => ({
        ...prevProfile,
        [id]: formatted,
      }));
    } else if (id === 'zipCode') {
      const formatted = formatCEP(value);
      setProfile((prevProfile) => ({
        ...prevProfile,
        [id]: formatted,
      }));
      
      // Buscar endereço quando CEP estiver completo (8 dígitos)
      const cleanCEP = formatted.replace(/\D/g, '');
      if (cleanCEP.length === 8) {
        fetchAddressByCEP(formatted);
      }
    } else {
      setProfile((prevProfile) => ({
        ...prevProfile,
        [id]: value,
      }));
    }
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);

      // Validação básica
      if (!profile.name.trim()) {
        toast.error('Nome é obrigatório');
        return;
      }

      if (!profile.email.trim()) {
        toast.error('Email é obrigatório');
        return;
      }

      // Validar email
      const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(profile.email)) {
        toast.error('Email inválido');
        return;
      }

      // Validar e normalizar website (se preenchido)
      if (profile.website && profile.website.trim()) {
        let websiteValue = profile.website.trim();
        
        // ✅ Aceita URLs que começam com www (ex: www.instagram.com)
        // ✅ Aceita URLs com protocolo (ex: https://seusite.com.br)
        // ✅ Aceita URLs sem protocolo nem www (ex: instagram.com)
        
        // Remove espaços e caracteres inválidos no início/fim
        websiteValue = websiteValue.replace(/^\s+|\s+$/g, '');
        
        // Se não começa com http:// ou https://, adiciona https://
        if (!websiteValue.match(/^https?:\/\//i)) {
          // Se começa com www., adiciona https:// antes
          if (websiteValue.match(/^www\./i)) {
            websiteValue = 'https://' + websiteValue;
          } else {
            // Se não começa com www nem protocolo, adiciona https://
            websiteValue = 'https://' + websiteValue;
          }
        }
        
        // Valida se é uma URL válida após normalização
        try {
          const url = new URL(websiteValue);
          // Verifica se tem um domínio válido
          if (!url.hostname || url.hostname.length < 3) {
            throw new Error('Domínio inválido');
          }
          
          // Atualiza o valor normalizado
          websiteValue = url.toString();
        } catch {
          toast.error('Website deve ser uma URL válida (ex: https://seusite.com.br ou www.instagram.com)');
          return;
        }
        
        // Limitar tamanho do website (500 caracteres)
        if (websiteValue.length > 500) {
          toast.error('Website muito longo. Máximo de 500 caracteres.');
          return;
        }
        
        // Atualiza o profile com o website normalizado
        profile.website = websiteValue;
      }

      const res = await fetch('/api/profile/client', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          companyName: profile.companyName,
          bio: profile.bio,
          address: profile.address,
          city: profile.city,
          state: profile.state,
          zipCode: profile.zipCode,
          website: profile.website,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao salvar perfil');
      }

      const updatedData = await res.json();
      
      // Atualizar estado local com os dados retornados pela API
      setProfile((prevProfile) => ({
        ...prevProfile,
        name: updatedData.name || prevProfile.name,
        email: updatedData.email || prevProfile.email,
        phone: updatedData.phone || prevProfile.phone,
        companyName: updatedData.companyName || prevProfile.companyName,
        bio: updatedData.bio || prevProfile.bio,
        address: updatedData.address || prevProfile.address,
        city: updatedData.city || prevProfile.city,
        state: updatedData.state || prevProfile.state,
        zipCode: updatedData.zipCode || prevProfile.zipCode,
        website: updatedData.website || prevProfile.website,
      }));

      toast.success('Perfil atualizado com sucesso!');
      setIsEditing(false);
    } catch (error: any) {
      console.error('Erro ao salvar perfil:', error);
      toast.error(error.message || 'Erro ao salvar alterações');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    // Recarregar dados originais ao cancelar
    loadProfile();
    setIsEditing(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo
    if (!file.type.startsWith('image/')) {
      toast.error('Apenas imagens são permitidas');
      return;
    }

    // Validar tamanho (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB');
      return;
    }

    try {
      setUploadingAvatar(true);
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await fetch('/api/profile/client/avatar', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao fazer upload');
      }

      const data = await res.json();
      setProfile((prev) => ({ ...prev, avatar: data.avatarUrl }));
      toast.success('Foto de perfil atualizada com sucesso!');
      
      // Recarregar perfil completo
      await loadProfile();
    } catch (error: any) {
      console.error('Erro ao fazer upload do avatar:', error);
      toast.error(error.message || 'Erro ao fazer upload da foto');
    } finally {
      setUploadingAvatar(false);
      if (e.target) e.target.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebarclient />
        <main className="flex-1 container mx-auto px-4 py-8 flex items-center justify-center">
          <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <ToastContainer position="top-right" autoClose={3000} />
      <Sidebarclient />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Meu Perfil</h1>
            <p className="text-muted-foreground mt-1">Gerencie suas informações pessoais e preferências</p>
          </div>
        </div>

        {/* Aviso de Perfil Incompleto */}
        {!isProfileComplete() && !isEditing && (
          <Card className="max-w-3xl mx-auto border-yellow-500/50 bg-yellow-50/50 dark:bg-yellow-950/20">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">
                  <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-yellow-900 dark:text-yellow-100 mb-1">
                    Complete seu perfil
                  </h3>
                  <p className="text-sm text-yellow-800 dark:text-yellow-200">
                    Para ter uma melhor experiência, complete suas informações de perfil, incluindo telefone, endereço completo e biografia.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 border-yellow-600 text-yellow-700 hover:bg-yellow-100 dark:border-yellow-500 dark:text-yellow-400 dark:hover:bg-yellow-900/30"
                    onClick={() => setIsEditing(true)}
                  >
                    <Pencil className="mr-2 h-3 w-3" />
                    Completar Perfil Agora
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Estatísticas */}
        {profile.stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total de Trabalhos</p>
                    <p className="text-2xl font-bold mt-1">{profile.stats.totalWorks}</p>
                  </div>
                  <Briefcase className="h-8 w-8 text-primary/60" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Trabalhos Concluídos</p>
                    <p className="text-2xl font-bold mt-1">{profile.stats.completedWorks}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-green-500/60" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Notas Fiscais</p>
                    <p className="text-2xl font-bold mt-1">{profile.stats.totalInvoices}</p>
                  </div>
                  <FileText className="h-8 w-8 text-blue-500/60" />
                </div>
              </CardContent>
            </Card>
          </div>
        )}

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
            {/* Foto de Perfil */}
            <div className="flex items-center gap-6">
              <div className="relative">
                <Avatar className="h-24 w-24 ring-4 ring-primary/20">
                  {profile.avatar ? (
                    <AvatarImage src={profile.avatar} alt={profile.name} />
                  ) : null}
                  <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/40">
                    <User className="h-12 w-12 text-primary" />
                  </AvatarFallback>
                </Avatar>
                {isEditing && (
                  <>
                    <label 
                      htmlFor="avatar-upload"
                      className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-2 cursor-pointer hover:bg-primary/90 transition-colors shadow-lg"
                    >
                      {uploadingAvatar ? (
                        <div className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Camera className="h-4 w-4" />
                      )}
                    </label>
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      ref={avatarInputRef}
                    />
                  </>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <Label htmlFor="name">Nome Completo</Label>
                {isEditing ? (
                  <Input id="name" value={profile.name} onChange={handleInputChange} />
                ) : (
                  <p className="text-lg font-medium">{profile.name}</p>
                )}
                {profile.createdAt && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Membro desde {format(new Date(profile.createdAt), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                  </p>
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

            {/* Informações de Contato */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email
                </Label>
                {isEditing ? (
                  <Input id="email" type="email" value={profile.email} onChange={handleInputChange} />
                ) : (
                  <p className="text-muted-foreground">{profile.email || "Não informado"}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Telefone
                </Label>
                {isEditing ? (
                  <Input id="phone" type="tel" value={profile.phone} onChange={handleInputChange} placeholder="(00) 00000-0000" maxLength={15} />
                ) : (
                  <p className="text-muted-foreground">{profile.phone || "Não informado"}</p>
                )}
              </div>
            </div>

            {/* Website */}
            <div className="space-y-2">
              <Label htmlFor="website" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Website
              </Label>
              {isEditing ? (
                <Input 
                  id="website" 
                  type="text" 
                  value={profile.website} 
                  onChange={handleInputChange} 
                  placeholder="https://seusite.com.br ou www.instagram.com" 
                  maxLength={500} 
                />
              ) : (
                <p className="text-muted-foreground">
                  {profile.website ? (
                    <a 
                      href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-primary hover:underline break-all"
                      title={profile.website}
                    >
                      {(() => {
                        try {
                          // Tenta criar URL (adiciona https:// se necessário)
                          const urlToParse = profile.website.startsWith('http') 
                            ? profile.website 
                            : `https://${profile.website}`;
                          const url = new URL(urlToParse);
                          // Mostrar apenas o domínio principal (remove www. e protocolo)
                          return url.hostname.replace(/^www\./i, '');
                        } catch {
                          // Se não for uma URL válida, mostrar os primeiros 50 caracteres
                          return profile.website.length > 50 
                            ? `${profile.website.substring(0, 50)}...` 
                            : profile.website;
                        }
                      })()}
                    </a>
                  ) : (
                    "Não informado"
                  )}
                </p>
              )}
            </div>

            {/* Endereço Completo */}
            <div className="space-y-4 p-4 bg-muted/30 rounded-lg border">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="h-4 w-4 text-primary" />
                <Label className="text-base font-semibold">Endereço</Label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="zipCode" className="flex items-center gap-2">
                    CEP
                    {loadingCEP && (
                      <div className="h-3 w-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    )}
                  </Label>
                  {isEditing ? (
                    <Input 
                      id="zipCode" 
                      value={profile.zipCode} 
                      onChange={handleInputChange} 
                      placeholder="00000-000" 
                      maxLength={9}
                      disabled={loadingCEP}
                    />
                  ) : (
                    <p className="text-muted-foreground">{profile.zipCode || "Não informado"}</p>
                  )}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="address">Endereço</Label>
                  {isEditing ? (
                    <Input id="address" value={profile.address} onChange={handleInputChange} placeholder="Rua, número, complemento" />
                  ) : (
                    <p className="text-muted-foreground">{profile.address || "Não informado"}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">Cidade</Label>
                  {isEditing ? (
                    <Input id="city" value={profile.city} onChange={handleInputChange} placeholder="Cidade" />
                  ) : (
                    <p className="text-muted-foreground">{profile.city || "Não informado"}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">Estado</Label>
                  {isEditing ? (
                    <Input id="state" value={profile.state} onChange={handleInputChange} placeholder="UF" maxLength={2} />
                  ) : (
                    <p className="text-muted-foreground">{profile.state || "Não informado"}</p>
                  )}
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancelar
                </Button>
                <Button 
                  onClick={handleSaveChanges}
                  disabled={saving}
                >
                  {saving ? 'Salvando...' : 'Salvar Alterações'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function ProfileClientPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Não renderiza até estar montado no cliente
  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return <ProfileClientContent />;
}