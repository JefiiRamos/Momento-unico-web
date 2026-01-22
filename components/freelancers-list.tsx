'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';

import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

import { CircleX, MoreVertical, PenLine } from 'lucide-react';

interface Freelancer {
    id: number;
    cpf: string;
    cnpj?: string;
    equipamento?: string;
    active: boolean;
    user: {
        id: number;
        name: string;
        email: string;
        avatar?: string | null;
    };
}

export function FreelancersList() {
    const [freelancersList, setFreelancersList] = useState<Freelancer[]>([]);
    const [selected, setSelected] = useState<Freelancer | null>(null);
    const [contractTypeFilter, setContractTypeFilter] = useState<'Todos' | 'CLT' | 'PJ'>('Todos');

    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        cpf: '',
        cnpj: '',
        equipamento: '',
        active: true,
    });

    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isPageLoading, setIsPageLoading] = useState(true);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState<string>('');

    async function loadFreelancers() {
        try {
            setIsPageLoading(true);
            const res = await fetch('/api/freelancers');
            if (!res.ok) throw new Error('Erro ao carregar freelancers.');

            setFreelancersList(await res.json());
        } catch (e) {
            console.error(e);
            toast.error('Erro ao carregar freelancers');
        } finally {
            setIsPageLoading(false);
        }
    }

    useEffect(() => {
        loadFreelancers();
    }, []);

    async function handleCreateFreelancer() {
        try {
            setIsActionLoading(true);
            setLoadingMessage('Cadastrando freelancer...');

            const res = await fetch('/api/freelancers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });

            if (!res.ok) throw new Error();

            toast.success('Freelancer cadastrado com sucesso!');

            setForm({
                name: '',
                email: '',
                password: '',
                cpf: '',
                cnpj: '',
                equipamento: '',
                active: true,
            });

            await loadFreelancers();
        } catch {
            toast.error('Erro ao cadastrar freelancer');
        } finally {
            setIsActionLoading(false);
            setLoadingMessage('');
        }
    }

    function openEditModal(f: Freelancer) {
        setSelected(f);
        setForm({
            name: f.user.name,
            email: f.user.email,
            password: '',
            cpf: f.cpf,
            cnpj: f.cnpj ?? '',
            equipamento: f.equipamento ?? '',
            active: f.active,
        });
        setIsEditOpen(true);
    }

    async function handleEditFreelancer() {
        if (!selected) return;

        try {
            setIsActionLoading(true);
            setLoadingMessage('Atualizando freelancer...');

            const res = await fetch(`/api/freelancers/${selected.id}`, {
                method: 'PUT',
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name,
                    email: form.email,
                    password: form.password || undefined,
                    cpf: form.cpf,
                    cnpj: form.cnpj,
                    equipamento: form.equipamento,
                    active: form.active,
                }),
            });

            if (!res.ok) throw new Error();

            toast.success("Freelancer atualizado com sucesso!");

            setIsEditOpen(false);
            await loadFreelancers();
        } catch {
            toast.error("Erro ao atualizar freelancer");
        } finally {
            setIsActionLoading(false);
            setLoadingMessage("");
        }
    }

    async function toggleActive(f: Freelancer) {
        try {
            setIsActionLoading(true);
            setLoadingMessage(f.active ? 'Desativando...' : 'Ativando...');

            const res = await fetch(`/api/freelancers/${f.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ active: !f.active }),
            });

            if (!res.ok) throw new Error();

            toast.success(
                `Freelancer ${!f.active ? 'ativado' : 'desativado'} com sucesso!`
            );

            await loadFreelancers();
        } catch {
            toast.error('Erro ao atualizar status do freelancer');
        } finally {
            setIsActionLoading(false);
            setLoadingMessage('');
        }
    }

    // Filtro CLT/PJ
    const filteredFreelancers = useMemo(() => {
        if (contractTypeFilter === 'Todos') {
            return freelancersList;
        }
        
        return freelancersList.filter((f) => {
            const hasCnpj = f.cnpj && f.cnpj.trim() !== '';
            if (contractTypeFilter === 'PJ') {
                return hasCnpj;
            } else {
                // CLT: não tem CNPJ ou CNPJ está vazio
                return !hasCnpj;
            }
        });
    }, [freelancersList, contractTypeFilter]);

    const showFullScreenLoading = isPageLoading || isActionLoading;

    return (
        <>
            {showFullScreenLoading && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur">
                    <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card px-8 py-6 shadow-xl">
                        <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                        <p className="text-sm text-muted-foreground">
                            {loadingMessage || 'Carregando...'}
                        </p>
                    </div>
                </div>
            )}

            <Card className="border-border">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Freelancers Cadastrados</CardTitle>
                            <CardDescription>
                                Gerenciar fotógrafos cadastrados no sistema
                            </CardDescription>
                        </div>

                        <Dialog>
                            <DialogTrigger asChild>
                                <Button>Adicionar Freelancer</Button>
                            </DialogTrigger>

                            <DialogContent className="sm:max-w-[500px]">
                                <DialogHeader>
                                    <DialogTitle>Cadastrar Freelancer</DialogTitle>
                                    <DialogDescription>
                                        Preencha os dados abaixo
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="space-y-3">
                                    {['name','email','password','cpf','cnpj','equipamento'].map((field) => (
                                        <Input
                                            key={field}
                                            placeholder={field === 'password' ? 'Senha' :
                                                field.charAt(0).toUpperCase() + field.slice(1)}
                                            type={field === 'password' ? 'password' : 'text'}
                                            value={(form as any)[field]}
                                            onChange={(e) =>
                                                setForm({ ...form, [field]: e.target.value })
                                            }
                                        />
                                    ))}
                                </div>

                                <DialogFooter>
                                    <Button onClick={handleCreateFreelancer}>Salvar</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </CardHeader>

                <CardContent>
                    {/* Filtro CLT/PJ */}
                    <div className="mb-4 flex items-center gap-4">
                        <span className="text-sm font-medium text-gray-700">Filtrar por:</span>
                        <Select
                            value={contractTypeFilter}
                            onValueChange={(value) => setContractTypeFilter(value as 'Todos' | 'CLT' | 'PJ')}
                        >
                            <SelectTrigger className="w-[150px]">
                                <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Todos">Todos</SelectItem>
                                <SelectItem value="CLT">CLT</SelectItem>
                                <SelectItem value="PJ">PJ</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-4">
                        {filteredFreelancers.length === 0 ? (
                            <p className="text-center text-muted-foreground py-8">
                                Nenhum freelancer encontrado com o filtro selecionado.
                            </p>
                        ) : (
                            filteredFreelancers.map((f) => (
                            <div
                                key={f.id}
                                className="flex items-center justify-between p-4 border rounded-lg"
                            >
                                <div className="flex items-center gap-4">
                                    <Avatar className="h-10 w-10 ring-2 ring-primary/20">
                                        {f.user.avatar ? (
                                            <AvatarImage src={f.user.avatar} alt={f.user.name} className="object-cover" />
                                        ) : null}
                                        <AvatarFallback className="bg-primary/10 text-primary">
                                            {f.user.name
                                                .split(' ')
                                                .map(n => n[0])
                                                .join('')
                                                .substring(0, 2)
                                                .toUpperCase()}
                                        </AvatarFallback>
                                    </Avatar>

                                    <div>
                                        <p className="font-semibold">{f.user.name}</p>
                                        <p className="text-sm text-muted-foreground">
                                            {f.user.email}
                                        </p>

                                        <Badge className={f.active ? 'bg-green-600' : 'bg-red-600'}>
                                            {f.active ? 'Ativo' : 'Inativo'}
                                        </Badge>
                                    </div>
                                </div>

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon">
                                            <MoreVertical className="h-5 w-5" />
                                        </Button>
                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => openEditModal(f)}>
                                            <PenLine className="h-4 w-4 mr-2" /> Editar
                                        </DropdownMenuItem>

                                        <DropdownMenuSeparator />

                                        <DropdownMenuItem onClick={() => toggleActive(f)}>
                                            <CircleX className="h-4 w-4 mr-2" />
                                            {f.active ? 'Desativar' : 'Ativar'}
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>

            {selected && (
                <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                    <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                            <DialogTitle>Editar Freelancer</DialogTitle>
                            <DialogDescription>
                                Atualize os dados desejados
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3">
                            <Input
                                placeholder="Nome"
                                value={form.name}
                                onChange={(e) =>
                                    setForm({ ...form, name: e.target.value })
                                }
                            />
                            <Input
                                placeholder="Email"
                                value={form.email}
                                onChange={(e) =>
                                    setForm({ ...form, email: e.target.value })
                                }
                            />
                            <Input
                                placeholder="Nova Senha (opcional)"
                                type="password"
                                value={form.password}
                                onChange={(e) =>
                                    setForm({ ...form, password: e.target.value })
                                }
                            />
                            <Input
                                placeholder="CPF"
                                value={form.cpf}
                                onChange={(e) =>
                                    setForm({ ...form, cpf: e.target.value })
                                }
                            />
                            <Input
                                placeholder="CNPJ"
                                value={form.cnpj}
                                onChange={(e) =>
                                    setForm({ ...form, cnpj: e.target.value })
                                }
                            />
                            <Input
                                placeholder="Equipamento"
                                value={form.equipamento}
                                onChange={(e) =>
                                    setForm({ ...form, equipamento: e.target.value })
                                }
                            />
                        </div>

                        <DialogFooter>
                            <Button onClick={handleEditFreelancer}>
                                Salvar Alterações
                            </Button>
                            <DialogClose asChild>
                                <Button variant="secondary">Cancelar</Button>
                            </DialogClose>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </>
    );
}
