"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import Sidebar from "@/app/sidebar/page";
import { toast } from "react-toastify";
import {
  Users,
  MapPin,
  ShoppingBag,
  MoreVertical,
  Eye,
  Mail,
  Phone,
  Calendar,
  UserCircle,
  Hash,
  Clock,
  Edit,
  Save,
  X,
  Lock,
} from "lucide-react";

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  createdAt: string;
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    password: "",
    confirmPassword: "",
  });
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  async function loadClients() {
    try {
      const res = await fetch("/api/clients");
      const data = await res.json();
      setClients(data);
    } catch (error) {
      console.error("Erro ao carregar clientes:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClients();
  }, []);

  const handleViewDetails = (client: Client) => {
    setSelectedClient(client);
    setEditForm({
      name: client.name,
      email: client.email,
      phone: client.phone || "",
    });
    setPasswordForm({
      password: "",
      confirmPassword: "",
    });
    setIsEditing(false);
    setIsChangingPassword(false);
    setPasswordError("");
    setConfirmPasswordError("");
    setIsModalOpen(true);
  };

  // Função para validar senha forte
  const validatePassword = (passwordValue: string): boolean => {
    const trimmedPassword = passwordValue.trim();
    
    if (!trimmedPassword) {
      setPasswordError('Senha é obrigatória');
      return false;
    }

    if (trimmedPassword.length < 8) {
      setPasswordError('A senha deve ter no mínimo 8 caracteres');
      return false;
    }

    if (!/[A-Z]/.test(trimmedPassword)) {
      setPasswordError('A senha deve conter pelo menos uma letra maiúscula');
      return false;
    }

    if (!/[0-9]/.test(trimmedPassword)) {
      setPasswordError('A senha deve conter pelo menos um número');
      return false;
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(trimmedPassword)) {
      setPasswordError('A senha deve conter pelo menos um caractere especial (!@#$%^&* etc.)');
      return false;
    }

    setPasswordError('');
    return true;
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const passwordValue = e.target.value;
    setPasswordForm({ ...passwordForm, password: passwordValue });
    
    if (passwordValue.length > 0) {
      validatePassword(passwordValue);
      if (passwordForm.confirmPassword) {
        if (passwordValue !== passwordForm.confirmPassword) {
          setConfirmPasswordError('As senhas não coincidem');
        } else {
          setConfirmPasswordError('');
        }
      }
    } else {
      setPasswordError('');
    }
  };

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const confirmValue = e.target.value;
    setPasswordForm({ ...passwordForm, confirmPassword: confirmValue });
    
    if (confirmValue.length > 0) {
      if (passwordForm.password !== confirmValue) {
        setConfirmPasswordError('As senhas não coincidem');
      } else {
        setConfirmPasswordError('');
      }
    } else {
      setConfirmPasswordError('');
    }
  };

  const handleStartChangePassword = () => {
    setIsChangingPassword(true);
    setPasswordForm({ password: "", confirmPassword: "" });
    setPasswordError("");
    setConfirmPasswordError("");
  };

  const handleCancelChangePassword = () => {
    setIsChangingPassword(false);
    setPasswordForm({ password: "", confirmPassword: "" });
    setPasswordError("");
    setConfirmPasswordError("");
  };

  const handleSavePassword = async () => {
    if (!selectedClient) return;

    if (!passwordForm.password || !passwordForm.confirmPassword) {
      toast.error('Preencha todos os campos');
      return;
    }

    if (!validatePassword(passwordForm.password)) {
      toast.error('Por favor, crie uma senha forte antes de continuar');
      return;
    }

    if (passwordForm.password !== passwordForm.confirmPassword) {
      setConfirmPasswordError('As senhas não coincidem');
      toast.error('As senhas não coincidem');
      return;
    }

    try {
      setIsSavingPassword(true);

      const res = await fetch(`/api/clients/${selectedClient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: passwordForm.password,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Erro ao atualizar senha");
      }

      toast.success("Senha atualizada com sucesso!");
      setIsChangingPassword(false);
      setPasswordForm({ password: "", confirmPassword: "" });
    } catch (error: any) {
      console.error("Erro ao atualizar senha:", error);
      toast.error(error.message || "Erro ao atualizar senha");
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleStartEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (selectedClient) {
      setEditForm({
        name: selectedClient.name,
        email: selectedClient.email,
        phone: selectedClient.phone || "",
      });
    }
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    if (!selectedClient) return;

    try {
      setIsSaving(true);

      const res = await fetch(`/api/clients/${selectedClient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone || null,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Erro ao atualizar cliente");
      }

      const updatedClient = await res.json();

      // Atualizar a lista de clientes
      setClients((prev) =>
        prev.map((client) =>
          client.id === selectedClient.id
            ? {
                ...client,
                name: updatedClient.name,
                email: updatedClient.email,
                phone: updatedClient.phone,
                avatar: updatedClient.avatar || client.avatar,
              }
            : client
        )
      );

      // Atualizar o cliente selecionado
      setSelectedClient({
        ...selectedClient,
        name: updatedClient.name,
        email: updatedClient.email,
        phone: updatedClient.phone,
        avatar: updatedClient.avatar || selectedClient.avatar,
      });

      toast.success("Cliente atualizado com sucesso!");
      setIsEditing(false);
    } catch (error: any) {
      console.error("Erro ao atualizar cliente:", error);
      toast.error(error.message || "Erro ao atualizar cliente");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
          <h1 className="text-3xl font-bold text-foreground text-center">
            Todos os Clientes
          </h1>

          <Card className="border-border">
            <CardHeader>
              <CardTitle>Lista de Clientes</CardTitle>
              <CardDescription>
                Informações completas de todos os clientes cadastrados
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center text-muted-foreground">
                  Carregando clientes...
                </p>
              ) : clients.length === 0 ? (
                <p className="text-center text-muted-foreground">
                  Nenhum cliente encontrado.
                </p>
              ) : (
                <div className="space-y-4">
                  {clients.map((client) => (
                    <div
                      key={client.id}
                      className="flex items-center justify-between gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <Avatar className="h-10 w-10 ring-2 ring-primary/20">
                          {client.avatar ? (
                            <AvatarImage src={client.avatar} alt={client.name} className="object-cover" />
                          ) : null}
                          <AvatarFallback className="bg-primary/10 text-primary">
                            <Users className="h-5 w-5" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">
                            {client.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Email: {client.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <MoreVertical className="h-4 w-4" />
                              <span className="sr-only">Abrir menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleViewDetails(client)}
                              className="flex items-center gap-2 cursor-pointer"
                            >
                              <Eye className="h-4 w-4" />
                              Ver mais
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </main>

        {selectedClient && (
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogContent className={isEditing || isChangingPassword ? "sm:max-w-[500px]" : "sm:max-w-[600px] max-h-[90vh] overflow-y-auto"}>
              <DialogHeader className={isEditing || isChangingPassword ? "" : "space-y-4 pb-4"}>
                {isEditing || isChangingPassword ? (
                  <>
                    <DialogTitle>
                      {isChangingPassword ? "Trocar Senha" : "Editar Cliente"}
                    </DialogTitle>
                    <DialogDescription>
                      {isChangingPassword
                        ? "Digite a nova senha do cliente"
                        : "Atualize os dados desejados"}
                    </DialogDescription>
                  </>
                ) : (
                  <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16 ring-4 ring-primary/20">
                      {selectedClient.avatar ? (
                        <AvatarImage src={selectedClient.avatar} alt={selectedClient.name} className="object-cover" />
                      ) : null}
                      <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/5 text-primary">
                        <UserCircle className="h-10 w-10" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <DialogTitle className="text-2xl font-bold">
                        {selectedClient.name}
                      </DialogTitle>
                      <DialogDescription className="text-base mt-1">
                        Perfil completo do cliente
                      </DialogDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleStartEdit}
                      className="shrink-0"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </DialogHeader>

              {isEditing ? (
                <div className="space-y-3">
                  <Input
                    placeholder="Nome"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm({ ...editForm, name: e.target.value })
                    }
                  />
                  <Input
                    placeholder="Email"
                    type="email"
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm({ ...editForm, email: e.target.value })
                    }
                  />
                  <Input
                    placeholder="Telefone"
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) =>
                      setEditForm({ ...editForm, phone: e.target.value })
                    }
                  />
                </div>
              ) : isChangingPassword ? (
                <div className="space-y-3">
                  <div className="relative">
                    <Input
                      placeholder="Nova Senha"
                      type={showPassword ? 'text' : 'password'}
                      value={passwordForm.password}
                      onChange={handlePasswordChange}
                      onBlur={() => validatePassword(passwordForm.password)}
                      className={passwordError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}
                      disabled={isSavingPassword}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                          <line x1="2" x2="22" y1="2" y2="22" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {passwordError && (
                    <p className="text-sm text-red-500">{passwordError}</p>
                  )}
                  {!passwordError && passwordForm.password.length > 0 && (
                    <p className="text-sm text-green-500">✓ Senha válida</p>
                  )}
                  <div className="relative">
                    <Input
                      placeholder="Confirmar Senha"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={passwordForm.confirmPassword}
                      onChange={handleConfirmPasswordChange}
                      onBlur={() => {
                        if (passwordForm.confirmPassword && passwordForm.password !== passwordForm.confirmPassword) {
                          setConfirmPasswordError('As senhas não coincidem');
                        } else {
                          setConfirmPasswordError('');
                        }
                      }}
                      className={confirmPasswordError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}
                      disabled={isSavingPassword}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                          <line x1="2" x2="22" y1="2" y2="22" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {confirmPasswordError && (
                    <p className="text-sm text-red-500">{confirmPasswordError}</p>
                  )}
                  {!confirmPasswordError && passwordForm.confirmPassword.length > 0 && passwordForm.password === passwordForm.confirmPassword && (
                    <p className="text-sm text-green-500">✓ Senhas coincidem</p>
                  )}
                </div>
              ) : (
                <div className="space-y-6 py-2">
                {/* Informações Pessoais */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground/80 uppercase tracking-wide flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Informações Pessoais
                  </h3>
                  <div className="grid gap-4 pl-6">
                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                        <Hash className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                          ID do Cliente
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          #{selectedClient.id}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                        <UserCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                          Nome
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          {selectedClient.name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                        <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                          Email
                        </p>
                        <a
                          href={`mailto:${selectedClient.email}`}
                          className="text-sm font-medium text-foreground hover:text-primary transition-colors break-all"
                        >
                          {selectedClient.email}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 shrink-0">
                        <Phone className="h-5 w-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                          Telefone
                        </p>
                        {selectedClient.phone ? (
                          <a
                            href={`tel:${selectedClient.phone}`}
                            className="text-sm font-medium text-foreground hover:text-primary transition-colors"
                          >
                            {selectedClient.phone}
                          </a>
                        ) : (
                          <p className="text-sm text-muted-foreground italic">
                            Não informado
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Trocar Senha */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground/80 uppercase tracking-wide flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Senha
                    </h3>
                    {!isChangingPassword && !isEditing && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleStartChangePassword}
                        className="text-xs"
                      >
                        <Lock className="h-3 w-3 mr-1" />
                        Trocar senha
                      </Button>
                    )}
                  </div>
                  
                  {isChangingPassword ? (
                    <div className="grid gap-4 pl-6">
                      <div className="space-y-2 p-4 rounded-lg border bg-muted/30">
                        <Label htmlFor="new-password">Nova senha</Label>
                        <div className="relative">
                          <Input
                            id="new-password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Digite a nova senha"
                            value={passwordForm.password}
                            onChange={handlePasswordChange}
                            onBlur={() => validatePassword(passwordForm.password)}
                            className={`w-full pr-10 ${
                              passwordError
                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                : ''
                            }`}
                            disabled={isSavingPassword}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showPassword ? (
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                                <line x1="2" x2="22" y1="2" y2="22" />
                              </svg>
                            )}
                          </button>
                        </div>
                        {passwordError && (
                          <p className="text-sm text-red-500 mt-1">{passwordError}</p>
                        )}
                        {!passwordError && passwordForm.password.length > 0 && (
                          <p className="text-sm text-green-500 mt-1">✓ Senha válida</p>
                        )}
                        {passwordForm.password.length === 0 && (
                          <p className="text-xs text-muted-foreground mt-1">
                            A senha deve ter: mínimo 8 caracteres, 1 maiúscula, 1 número e 1 caractere especial
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 p-4 rounded-lg border bg-muted/30">
                        <Label htmlFor="confirm-new-password">Confirmar senha</Label>
                        <div className="relative">
                          <Input
                            id="confirm-new-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder="Digite a senha novamente"
                            value={passwordForm.confirmPassword}
                            onChange={handleConfirmPasswordChange}
                            onBlur={() => {
                              if (passwordForm.confirmPassword && passwordForm.password !== passwordForm.confirmPassword) {
                                setConfirmPasswordError('As senhas não coincidem');
                              } else {
                                setConfirmPasswordError('');
                              }
                            }}
                            className={`w-full pr-10 ${
                              confirmPasswordError
                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                : ''
                            }`}
                            disabled={isSavingPassword}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {showConfirmPassword ? (
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                                <line x1="2" x2="22" y1="2" y2="22" />
                              </svg>
                            )}
                          </button>
                        </div>
                        {confirmPasswordError && (
                          <p className="text-sm text-red-500 mt-1">{confirmPasswordError}</p>
                        )}
                        {!confirmPasswordError && passwordForm.confirmPassword.length > 0 && passwordForm.password === passwordForm.confirmPassword && (
                          <p className="text-sm text-green-500 mt-1">✓ Senhas coincidem</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-4 pl-6">
                      <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 shrink-0">
                          <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                            Senha
                          </p>
                          <p className="text-sm text-muted-foreground italic">
                            ••••••••
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Informações da Conta */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground/80 uppercase tracking-wide flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Informações da Conta
                  </h3>
                  <div className="grid gap-4 pl-6">
                    <div className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 shrink-0">
                        <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                          Cliente Desde
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          {new Date(selectedClient.createdAt).toLocaleDateString(
                            "pt-BR",
                            {
                              day: "2-digit",
                              month: "long",
                              year: "numeric",
                            }
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {(() => {
                            const createdDate = new Date(
                              selectedClient.createdAt
                            );
                            const now = new Date();
                            const diffTime = Math.abs(
                              now.getTime() - createdDate.getTime()
                            );
                            const diffDays = Math.ceil(
                              diffTime / (1000 * 60 * 60 * 24)
                            );
                            const diffMonths = Math.floor(diffDays / 30);
                            const diffYears = Math.floor(diffDays / 365);

                            if (diffYears > 0) {
                              return `Há ${diffYears} ${diffYears === 1 ? "ano" : "anos"}`;
                            } else if (diffMonths > 0) {
                              return `Há ${diffMonths} ${diffMonths === 1 ? "mês" : "meses"}`;
                            } else {
                              return `Há ${diffDays} ${diffDays === 1 ? "dia" : "dias"}`;
                            }
                          })()}
                        </p>
                      </div>
                    </div>
                    </div>
                  </div>
                </div>
              )}

              {!isEditing && !isChangingPassword && <Separator className="my-4" />}

              <DialogFooter>
                {isChangingPassword ? (
                  <>
                    <Button
                      onClick={handleSavePassword}
                      disabled={isSavingPassword || !passwordForm.password || !passwordForm.confirmPassword}
                    >
                      {isSavingPassword ? "Salvando..." : "Salvar Alterações"}
                    </Button>
                    <DialogClose asChild>
                      <Button variant="secondary" onClick={handleCancelChangePassword} disabled={isSavingPassword}>
                        Cancelar
                      </Button>
                    </DialogClose>
                  </>
                ) : isEditing ? (
                  <>
                    <Button
                      onClick={handleSaveEdit}
                      disabled={isSaving || !editForm.name || !editForm.email}
                    >
                      {isSaving ? "Salvando..." : "Salvar Alterações"}
                    </Button>
                    <DialogClose asChild>
                      <Button variant="secondary" onClick={handleCancelEdit} disabled={isSaving}>
                        Cancelar
                      </Button>
                    </DialogClose>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={handleStartChangePassword}
                    >
                      Trocar Senha
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleStartEdit}
                    >
                      Editar
                    </Button>
                    <DialogClose asChild>
                      <Button variant="secondary">Fechar</Button>
                    </DialogClose>
                  </>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}
