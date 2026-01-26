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
import Sidebarfreela from "../sidebarfreela/page";
import { Pencil, User, Camera, Mail, Phone, MapPin, Globe, Calendar, Briefcase, CheckCircle2, FileText, AlertTriangle, Plus, X, Trash2, Edit2, Image as ImageIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import Image from "next/image";
import { toast } from "react-toastify";
import { ToastContainer } from "react-toastify";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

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
  equipments: string;
  createdAt?: string;
  stats?: {
    totalWorks: number;
    completedWorks: number;
    totalInvoices: number;
  };
}

interface PortfolioItem {
  id: number;
  imageUrl: string;
  caption?: string;
  createdAt: string;
  updatedAt: string;
}

function ProfileFreelaContent() {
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
    equipments: "",
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [loadingCEP, setLoadingCEP] = useState(false);
  
  // Estados do portfólio
  const [portfolios, setPortfolios] = useState<PortfolioItem[]>([]);
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);
  const [showAddPortfolio, setShowAddPortfolio] = useState(false);
  const [showViewPortfolio, setShowViewPortfolio] = useState(false);
  const [selectedPortfolio, setSelectedPortfolio] = useState<PortfolioItem | null>(null);
  const [editingPortfolio, setEditingPortfolio] = useState<PortfolioItem | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newPortfolio, setNewPortfolio] = useState({ imageUrl: '', caption: '' });
  const portfolioImageRef = useRef<HTMLInputElement | null>(null);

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
    loadPortfolio();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/profile/freelancer');
      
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
        equipments: data.equipments || '',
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

  const loadPortfolio = async () => {
    try {
      setLoadingPortfolio(true);
      const res = await fetch('/api/portfolio');
      
      if (!res.ok) {
        // Se for 404 ou outro erro, inicializar com array vazio
        if (res.status === 404) {
          setPortfolios([]);
          return;
        }
        throw new Error('Erro ao carregar portfólio');
      }

      const data = await res.json();
      setPortfolios(data || []);
    } catch (error) {
      console.error('Erro ao carregar portfólio:', error);
      toast.error('Erro ao carregar portfólio');
      // Garantir que o estado seja um array vazio em caso de erro
      setPortfolios([]);
    } finally {
      setLoadingPortfolio(false);
    }
  };

  // Função para formatar telefone com máscara
  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    const limited = numbers.slice(0, 11);
    
    if (limited.length <= 10) {
      return limited.replace(/(\d{2})(\d{4})(\d{0,4})/, (match, p1, p2, p3) => {
        if (p3) return `(${p1}) ${p2}-${p3}`;
        if (p2) return `(${p1}) ${p2}`;
        if (p1) return `(${p1}`;
        return limited;
      });
    } else {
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
    const numbers = value.replace(/\D/g, '');
    const limited = numbers.slice(0, 8);
    
    return limited.replace(/(\d{5})(\d{0,3})/, (match, p1, p2) => {
      if (p2) return `${p1}-${p2}`;
      return limited;
    });
  };

  // Função para buscar endereço pelo CEP
  const fetchAddressByCEP = async (cep: string) => {
    const cleanCEP = cep.replace(/\D/g, '');
    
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

      if (!profile.name.trim()) {
        toast.error('Nome é obrigatório');
        return;
      }

      if (!profile.email.trim()) {
        toast.error('Email é obrigatório');
        return;
      }

      const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(profile.email)) {
        toast.error('Email inválido');
        return;
      }

      if (profile.website && profile.website.trim()) {
        try {
          new URL(profile.website);
        } catch {
          toast.error('Website deve ser uma URL válida (ex: https://seusite.com.br)');
          return;
        }
        
        if (profile.website.length > 500) {
          toast.error('Website muito longo. Máximo de 500 caracteres.');
          return;
        }
      }

      const res = await fetch('/api/profile/freelancer', {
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
          equipments: profile.equipments,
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
        equipments: updatedData.equipments || prevProfile.equipments,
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
    loadProfile();
    setIsEditing(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Apenas imagens são permitidas');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB');
      return;
    }

    try {
      setUploadingAvatar(true);
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await fetch('/api/profile/freelancer/avatar', {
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
      await loadProfile();
    } catch (error: any) {
      console.error('Erro ao fazer upload do avatar:', error);
      toast.error(error.message || 'Erro ao fazer upload da foto');
    } finally {
      setUploadingAvatar(false);
      if (e.target) e.target.value = '';
    }
  };

  // Funções do Portfólio
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Apenas imagens são permitidas');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 10MB');
      return;
    }

    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch('/api/portfolio/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao fazer upload');
      }

      const data = await res.json();
      setNewPortfolio((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      toast.success('Imagem enviada com sucesso!');
    } catch (error: any) {
      console.error('Erro ao fazer upload da imagem:', error);
      toast.error(error.message || 'Erro ao fazer upload da imagem');
    } finally {
      setUploadingImage(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleAddPortfolio = async () => {
    if (!newPortfolio.imageUrl) {
      toast.error('Selecione uma imagem');
      return;
    }

    try {
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageUrl: newPortfolio.imageUrl,
          caption: newPortfolio.caption || null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao criar post');
      }

      toast.success('Post adicionado ao portfólio!');
      setShowAddPortfolio(false);
      setNewPortfolio({ imageUrl: '', caption: '' });
      await loadPortfolio();
    } catch (error: any) {
      console.error('Erro ao adicionar post:', error);
      toast.error(error.message || 'Erro ao adicionar post');
    }
  };

  const handleEditPortfolio = async () => {
    if (!editingPortfolio) return;

    try {
      const res = await fetch(`/api/portfolio/${editingPortfolio.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          caption: editingPortfolio.caption || null,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao atualizar post');
      }

      toast.success('Post atualizado com sucesso!');
      setEditingPortfolio(null);
      await loadPortfolio();
    } catch (error: any) {
      console.error('Erro ao atualizar post:', error);
      toast.error(error.message || 'Erro ao atualizar post');
    }
  };

  const handleDeletePortfolio = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir este post?')) {
      return;
    }

    try {
      const res = await fetch(`/api/portfolio/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Erro ao deletar post');
      }

      toast.success('Post excluído com sucesso!');
      await loadPortfolio();
      if (selectedPortfolio?.id === id) {
        setShowViewPortfolio(false);
        setSelectedPortfolio(null);
      }
    } catch (error: any) {
      console.error('Erro ao deletar post:', error);
      toast.error(error.message || 'Erro ao deletar post');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebarfreela />
        <main className="flex-1 container mx-auto px-4 py-8 flex items-center justify-center">
          <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <ToastContainer position="top-right" autoClose={3000} />
      <Sidebarfreela />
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
                <p className="text-muted-foreground whitespace-pre-wrap">{profile.bio || "Não informado"}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="equipments">Equipamentos</Label>
              {isEditing ? (
                <Textarea id="equipments" value={profile.equipments} onChange={handleInputChange} rows={3} />
              ) : (
                <p className="text-muted-foreground whitespace-pre-wrap">{profile.equipments || "Não informado"}</p>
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
                <Input id="website" type="url" value={profile.website} onChange={handleInputChange} placeholder="https://seusite.com.br" maxLength={500} />
              ) : (
                <p className="text-muted-foreground">
                  {profile.website ? (
                    <a 
                      href={profile.website} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-primary hover:underline break-all"
                      title={profile.website}
                    >
                      {(() => {
                        try {
                          const url = new URL(profile.website);
                          return url.hostname.replace('www.', '');
                        } catch {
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

        {/* Seção de Portfólio */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Portfólio</CardTitle>
                <CardDescription>Mostre seu trabalho e conquistas profissionais</CardDescription>
              </div>
              <Button onClick={() => setShowAddPortfolio(true)}>
                <Plus className="mr-2 h-4 w-4" /> Novo Post
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingPortfolio ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              </div>
            ) : portfolios.length === 0 ? (
              <div className="text-center py-12">
                <ImageIcon className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground mb-4">Nenhum post no portfólio ainda</p>
                <Button onClick={() => setShowAddPortfolio(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Adicionar Primeiro Post
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {portfolios.map((item) => (
                  <div
                    key={item.id}
                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg border bg-muted/30 hover:border-primary/50 transition-all"
                    onClick={() => {
                      setSelectedPortfolio(item);
                      setShowViewPortfolio(true);
                    }}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.caption || 'Post do portfólio'}
                      fill
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingPortfolio(item);
                          }}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePortfolio(item.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Modal para Adicionar Post */}
        <Dialog open={showAddPortfolio} onOpenChange={setShowAddPortfolio}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Novo Post no Portfólio</DialogTitle>
              <DialogDescription>Adicione uma imagem e uma legenda para seu portfólio</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="portfolio-image">Imagem</Label>
                {newPortfolio.imageUrl ? (
                  <div className="relative aspect-square w-full rounded-lg overflow-hidden border">
                    <Image
                      src={newPortfolio.imageUrl}
                      alt="Preview"
                      fill
                      className="object-cover"
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={() => setNewPortfolio((prev) => ({ ...prev, imageUrl: '' }))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed rounded-lg p-12 text-center">
                    <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-sm text-muted-foreground mb-4">
                      Clique para selecionar uma imagem
                    </p>
                    <input
                      id="portfolio-image-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      ref={portfolioImageRef}
                    />
                    <Button 
                      variant="outline" 
                      disabled={uploadingImage}
                      onClick={() => portfolioImageRef.current?.click()}
                      type="button"
                    >
                      <Camera className="mr-2 h-4 w-4" />
                      {uploadingImage ? 'Enviando...' : 'Selecionar Imagem'}
                    </Button>
                    <p className="text-xs text-muted-foreground mt-3">
                      Formatos: JPG, PNG, GIF, WEBP (máx. 10MB)
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="portfolio-caption">Legenda (Opcional)</Label>
                <Textarea
                  id="portfolio-caption"
                  value={newPortfolio.caption}
                  onChange={(e) => setNewPortfolio((prev) => ({ ...prev, caption: e.target.value }))}
                  placeholder="Escreva uma legenda para sua foto..."
                  rows={4}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => {
                  setShowAddPortfolio(false);
                  setNewPortfolio({ imageUrl: '', caption: '' });
                }}>
                  Cancelar
                </Button>
                <Button onClick={handleAddPortfolio} disabled={!newPortfolio.imageUrl || uploadingImage}>
                  Publicar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal para Visualizar Post */}
        <Dialog open={showViewPortfolio} onOpenChange={setShowViewPortfolio}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
            <DialogHeader className="sr-only">
              <DialogTitle>Visualizar Post do Portfólio</DialogTitle>
            </DialogHeader>
            {selectedPortfolio && (
              <div className="grid md:grid-cols-2">
                <div className="relative aspect-square md:aspect-auto md:h-[600px] bg-black">
                  <Image
                    src={selectedPortfolio.imageUrl}
                    alt={selectedPortfolio.caption || 'Post do portfólio'}
                    fill
                    className="object-contain"
                  />
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        {profile.avatar ? (
                          <AvatarImage src={profile.avatar} alt={profile.name} />
                        ) : null}
                        <AvatarFallback>
                          <User className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{profile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(selectedPortfolio.createdAt), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingPortfolio(selectedPortfolio);
                          setShowViewPortfolio(false);
                        }}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeletePortfolio(selectedPortfolio.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {selectedPortfolio.caption && (
                    <div className="pt-4 border-t">
                      <p className="whitespace-pre-wrap">{selectedPortfolio.caption}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal para Editar Post */}
        <Dialog open={!!editingPortfolio} onOpenChange={(open) => !open && setEditingPortfolio(null)}>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Editar Post</DialogTitle>
              <DialogDescription>Edite a legenda do seu post</DialogDescription>
            </DialogHeader>
            {editingPortfolio && (
              <div className="space-y-4 py-4">
                <div className="relative aspect-square w-full rounded-lg overflow-hidden border">
                  <Image
                    src={editingPortfolio.imageUrl}
                    alt="Post"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-caption">Legenda</Label>
                  <Textarea
                    id="edit-caption"
                    value={editingPortfolio.caption || ''}
                    onChange={(e) => setEditingPortfolio((prev) => prev ? { ...prev, caption: e.target.value } : null)}
                    placeholder="Escreva uma legenda para sua foto..."
                    rows={4}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setEditingPortfolio(null)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleEditPortfolio}>
                    Salvar Alterações
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

export default function ProfileFreelaPage() {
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

  return <ProfileFreelaContent />;
}
