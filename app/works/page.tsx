'use client';

import ModalAddWork from '@/components/modal-add-work';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ChangeEvent, useEffect, useMemo, useState, useRef } from 'react';
import Sidebar from '../sidebar/page';
import { X, Plus, Upload, File, Trash2, Eye, Calendar, User, AlertCircle, Target, Clock, UserCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'react-toastify';
import { AddressInput } from '@/components/address-input';

// ----------------------------------------------------
// INTERFACE DE DADOS (WORK)
// ----------------------------------------------------
type WorkStatus = 'aberta' | 'em andamento' | 'concluída' | 'pendente';

interface ChecklistItem {
    id?: number;
    text: string;
    completed: boolean;
    order: number;
}

interface WorkAttachment {
    id: number;
    url: string;
    filename: string;
    fileSize?: number;
    mimeType?: string;
}

interface Work {
    id: string;
    title: string;
    client: string;
    clientId?: number; // Adicionado para vincular ao User
    date: string;
    status: WorkStatus;
    details: string;
    urgency: 'Alta' | 'Média' | 'Baixa';
    difficulty: 'Fácil' | 'Média' | 'Difícil';
    freelancerResponsible: string;
    technicalDescription: string;
    observation: string;
    location?: string;
    checklistItems?: ChecklistItem[];
    attachments?: WorkAttachment[];
}

// ----------------------------------------------------
// INTERFACE DE PROPS DO FORMULÁRIO
// ----------------------------------------------------
interface FreelancerOption {
    id: number;
    name: string;
    email: string;
}

interface ClientOption {
    id: number;
    name: string;
    email: string;
}

interface WorkFormProps {
    initial?: Work;
    onSubmit: (form: Work) => void;
    freelancers: FreelancerOption[];
    clients: ClientOption[];
    onCancel?: () => void;
}

const statusOptions: WorkStatus[] = [
    'aberta',
    'em andamento',
    'concluída',
    'pendente',
];

// Função para normalizar status do banco para o formato do frontend
function normalizeStatusFromDB(status: string | null | undefined): WorkStatus {
    if (!status) return 'aberta';
    
    const normalized = status
        .toLowerCase()
        .normalize('NFD') // remove acentos
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/_/g, ' '); // underscore vira espaço
    
    // Mapeia os valores do banco para os valores do frontend
    if (normalized === 'concluida' || normalized === 'concluída') {
        return 'concluída';
    }
    if (normalized === 'em andamento' || normalized === 'emandamento') {
        return 'em andamento';
    }
    if (normalized === 'pendente') {
        return 'pendente';
    }
    if (normalized === 'aberta' || normalized === 'aberto') {
        return 'aberta';
    }
    
    return 'aberta'; // default
}

/* ----------------------------- VIEW COMPONENT ----------------------------- */
function WorkView({ 
    work, 
    onEdit 
}: { 
    work: Work;
    onEdit?: () => void;
}) {
    const getStatusColor = (status: string) => {
        const statusLower = status.toLowerCase();
        if (statusLower === 'concluída' || statusLower === 'concluida') {
            return 'bg-green-100 text-green-700 border-green-200';
        }
        if (statusLower === 'em andamento' || statusLower === 'emandamento') {
            return 'bg-blue-100 text-blue-700 border-blue-200';
        }
        if (statusLower === 'pendente') {
            return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        }
        return 'bg-gray-100 text-gray-700 border-gray-200';
    };

    const getUrgencyColor = (urgency: string) => {
        if (urgency === 'Alta') return 'text-red-600 bg-red-50 border-red-200';
        if (urgency === 'Média') return 'text-orange-600 bg-orange-50 border-orange-200';
        return 'text-green-600 bg-green-50 border-green-200';
    };

    const getDifficultyColor = (difficulty: string) => {
        if (difficulty === 'Difícil' || difficulty === 'Alta') return 'text-red-600 bg-red-50 border-red-200';
        if (difficulty === 'Média') return 'text-orange-600 bg-orange-50 border-orange-200';
        return 'text-green-600 bg-green-50 border-green-200';
    };

    return (
        <div className="space-y-6">
            {/* Header com Título e Botão de Editar */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b">
                <div className="flex-1">
                    <h2 className="text-2xl font-bold text-foreground mb-2">
                        {work.title}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        ID: {work.id}
                    </p>
                </div>
                {onEdit && (
                    <Button
                        onClick={onEdit}
                        variant="outline"
                        size="sm"
                        className="flex-shrink-0"
                    >
                        Editar
                    </Button>
                )}
            </div>

            {/* Informações Gerais */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <div className="h-1 w-1 rounded-full bg-primary"></div>
                Informações Gerais
            </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Cliente</Label>
                        <p className="text-sm font-medium text-foreground">
                            {work.client || 'Não informado'}
                        </p>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Prazo de Entrega</Label>
                        <p className="text-sm font-medium text-foreground">
                            {work.date || 'Não definido'}
                        </p>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Localização</Label>
                        <p className="text-sm font-medium text-foreground">
                            {work.location || 'Não informado'}
                        </p>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Status</Label>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(work.status)}`}>
                            {work.status.charAt(0).toUpperCase() + work.status.slice(1)}
                    </span>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Freelancer Responsável</Label>
                        <p className="text-sm font-medium text-primary">
                            {work.freelancerResponsible || 'Não atribuído'}
                        </p>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Urgência</Label>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getUrgencyColor(work.urgency)}`}>
                        {work.urgency}
                    </span>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Dificuldade</Label>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getDifficultyColor(work.difficulty)}`}>
                        {work.difficulty}
                    </span>
                    </div>
                </div>
            </div>

            {/* Detalhes do Projeto */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <div className="h-1 w-1 rounded-full bg-primary"></div>
                Detalhes do Projeto
            </h3>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Detalhes</Label>
                        <div className="p-3 bg-muted rounded-lg border min-h-[60px]">
                            <p className="text-sm text-foreground whitespace-pre-wrap">
                                {work.details || 'Nenhum detalhe informado.'}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Descrição Técnica</Label>
                        <div className="p-3 bg-muted rounded-lg border min-h-[60px]">
                            <p className="text-sm text-foreground whitespace-pre-wrap">
                                {work.technicalDescription || 'Nenhuma descrição técnica informada.'}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">Observações Internas</Label>
                        <div className="p-3 bg-muted rounded-lg border min-h-[60px]">
                            <p className="text-sm text-foreground whitespace-pre-wrap">
                                {work.observation || 'Nenhuma observação registrada.'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Checklist */}
            {work.checklistItems && work.checklistItems.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                        <div className="h-1 w-1 rounded-full bg-primary"></div>
                        Checklist
                    </h3>
                    <div className="space-y-2">
                        {work.checklistItems.map((item, index) => (
                            <div key={item.id || index} className="flex items-center gap-2 p-2 bg-muted rounded">
                                <Checkbox checked={item.completed} disabled />
                                <span
                                    className={`text-sm ${
                                        item.completed ? 'line-through text-muted-foreground' : ''
                                    }`}
                                >
                                    {item.text}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Anexos */}
            {work.attachments && work.attachments.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                        <div className="h-1 w-1 rounded-full bg-primary"></div>
                        Anexos
                    </h3>
                    <div className="space-y-2">
                        {work.attachments.map((attachment) => (
                            <div
                                key={attachment.id}
                                className="flex items-center justify-between p-3 bg-muted rounded-lg border"
                            >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <File className="h-4 w-4 flex-shrink-0" />
                                    <a
                                        href={attachment.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-sm text-primary hover:underline truncate"
                                    >
                                        {attachment.filename}
                                    </a>
                                    {attachment.fileSize && (
                                        <span className="text-xs text-muted-foreground">
                                            ({attachment.fileSize < 1024 ? attachment.fileSize + ' B' : attachment.fileSize < 1024 * 1024 ? (attachment.fileSize / 1024).toFixed(1) + ' KB' : (attachment.fileSize / (1024 * 1024)).toFixed(1) + ' MB'})
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

/* ----------------------------- CHECKLIST COMPONENT ----------------------------- */
function ChecklistSection({ 
    workId, 
    initialItems,
    onItemsChange 
}: { 
    workId: string; 
    initialItems: ChecklistItem[];
    onItemsChange?: (items: ChecklistItem[]) => void;
}) {
    interface ChecklistTemplate {
        id: number;
        name: string;
        items: { text: string; order?: number }[];
    }

    const [items, setItems] = useState<ChecklistItem[]>(initialItems);
    const [newItemText, setNewItemText] = useState('');
    const [loading, setLoading] = useState(false);
    const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
    const [templatesLoading, setTemplatesLoading] = useState(false);
    const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState(false);
    const [templateName, setTemplateName] = useState('');

    useEffect(() => {
        if (workId && workId !== 'new') {
            loadChecklist();
        }
    }, [workId]);

    useEffect(() => {
        loadTemplates();
    }, []);

    const loadChecklist = async () => {
        if (workId === 'new') return;
        try {
            const res = await fetch(`/api/works/${workId}/checklist`);
            if (res.ok) {
                const data = await res.json();
                setItems(data);
                onItemsChange?.(data);
            }
        } catch (error) {
            console.error('Erro ao carregar checklist:', error);
        }
    };

    const loadTemplates = async () => {
        try {
            setTemplatesLoading(true);
            const res = await fetch('/api/checklist-templates');
            if (!res.ok) {
                return;
            }
            const data = await res.json();
            setTemplates(data.templates || []);
        } catch (error) {
            console.error('Erro ao carregar modelos de checklist:', error);
        } finally {
            setTemplatesLoading(false);
        }
    };

    const addItem = async () => {
        if (!newItemText.trim()) return;

        if (workId === 'new') {
            // Se for novo trabalho, apenas adiciona localmente
            const newItem: ChecklistItem = {
                text: newItemText.trim(),
                completed: false,
                order: items.length,
            };
            const updatedItems = [...items, newItem];
            setItems(updatedItems);
            onItemsChange?.(updatedItems);
            setNewItemText('');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`/api/works/${workId}/checklist`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: newItemText.trim(),
                    order: items.length,
                }),
            });
            if (res.ok) {
                const newItem = await res.json();
                const updatedItems = [...items, newItem];
                setItems(updatedItems);
                onItemsChange?.(updatedItems);
                setNewItemText('');
            }
        } catch (error) {
            console.error('Erro ao adicionar item:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleItem = async (index: number) => {
        const updatedItems = [...items];
        updatedItems[index].completed = !updatedItems[index].completed;

        if (workId === 'new') {
            setItems(updatedItems);
            onItemsChange?.(updatedItems);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`/api/works/${workId}/checklist`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items: updatedItems }),
            });
            if (res.ok) {
                const data = await res.json();
                setItems(data);
                onItemsChange?.(data);
            }
        } catch (error) {
            console.error('Erro ao atualizar item:', error);
        } finally {
            setLoading(false);
        }
    };

    const deleteItem = async (index: number) => {
        const item = items[index];
        if (!item.id) {
            // Item local, apenas remove
            const updatedItems = items.filter((_, i) => i !== index);
            setItems(updatedItems);
            onItemsChange?.(updatedItems);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`/api/works/${workId}/checklist?itemId=${item.id}`, {
                method: 'DELETE',
            });
            if (res.ok) {
                const updatedItems = items.filter((_, i) => i !== index);
                setItems(updatedItems);
                onItemsChange?.(updatedItems);
            }
        } catch (error) {
            console.error('Erro ao deletar item:', error);
        } finally {
            setLoading(false);
        }
    };

    const applyTemplate = async (templateId: number) => {
        const template = templates.find((t) => t.id === templateId);
        if (!template) return;

        const existingTexts = new Set(
            items.map((i) => i.text.trim().toLowerCase())
        );

        const baseOrder = items.length;
        const templateItems: ChecklistItem[] = template.items
            .filter((t) => t.text && t.text.trim())
            .filter(
                (t) => !existingTexts.has(t.text.trim().toLowerCase())
            )
            .map((t, index) => ({
                text: t.text.trim(),
                completed: false,
                order:
                    typeof t.order === 'number'
                        ? t.order
                        : baseOrder + index,
            }));

        if (templateItems.length === 0) {
            toast.info('Todos os itens deste modelo já estão no checklist.');
            return;
        }

        const updatedItems = [...items, ...templateItems];
        setItems(updatedItems);
        onItemsChange?.(updatedItems);

        if (workId === 'new') {
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`/api/works/${workId}/checklist`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ items: updatedItems }),
            });
            if (res.ok) {
                const data = await res.json();
                setItems(data);
                onItemsChange?.(data);
                toast.success('Modelo aplicado ao checklist.');
            }
        } catch (error) {
            console.error('Erro ao aplicar modelo de checklist:', error);
            toast.error('Erro ao aplicar modelo de checklist.');
        } finally {
            setLoading(false);
        }
    };

    const saveCurrentAsTemplate = async () => {
        const validItems = items.filter(
            (i) => i.text && i.text.trim()
        );
        if (validItems.length === 0) {
            toast.error('Adicione itens ao checklist antes de salvar um modelo.');
            return;
        }

        setIsSaveTemplateModalOpen(true);
        if (!templateName) {
            // sugestão básica de nome, sem obrigar
            setTemplateName('Modelo de checklist');
        }
    };

    const confirmSaveTemplate = async () => {
        const validItems = items.filter(
            (i) => i.text && i.text.trim()
        );
        if (validItems.length === 0) {
            toast.error('Adicione itens ao checklist antes de salvar um modelo.');
            return;
        }

        if (!templateName || !templateName.trim()) {
            toast.error('Digite um nome para o modelo.');
            return;
        }

        try {
            setLoading(true);
            const res = await fetch('/api/checklist-templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: templateName.trim(),
                    items: validItems.map((i) => ({
                        text: i.text,
                        order: i.order,
                    })),
                }),
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({
                    error: 'Erro ao salvar modelo.',
                }));
                toast.error(errorData.error || 'Erro ao salvar modelo.');
                return;
            }

            const data = await res.json();
            setTemplates((prev) => [data.template, ...prev]);
            toast.success('Modelo de checklist salvo com sucesso!');
            setIsSaveTemplateModalOpen(false);
            setTemplateName('');
        } catch (error) {
            console.error('Erro ao salvar modelo de checklist:', error);
            toast.error('Erro ao salvar modelo de checklist.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <Label className="text-sm font-medium">Checklist</Label>
                <div className="flex items-center gap-2">
                    {templates.length > 0 && (
                        <Select
                            onValueChange={(value) =>
                                applyTemplate(Number(value))
                            }
                            disabled={loading || templatesLoading}
                        >
                            <SelectTrigger className="w-[200px] h-8 text-xs">
                                <SelectValue placeholder="Aplicar modelo" />
                            </SelectTrigger>
                            <SelectContent>
                                {templates.map((template) => (
                                    <SelectItem
                                        key={template.id}
                                        value={template.id.toString()}
                                    >
                                        {template.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={saveCurrentAsTemplate}
                        disabled={loading || items.length === 0}
                        className="h-8 text-xs"
                    >
                        Salvar como modelo
                    </Button>
                </div>
            </div>
            <div className="border rounded-lg p-4 space-y-2">
                {items.map((item, index) => (
                    <div key={item.id || index} className="flex items-center gap-2">
                        <Checkbox
                            checked={item.completed}
                            onCheckedChange={() => toggleItem(index)}
                            disabled={loading}
                        />
                        <span
                            className={`flex-1 text-sm ${
                                item.completed ? 'line-through text-muted-foreground' : ''
                            }`}
                        >
                            {item.text}
                        </span>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteItem(index)}
                            disabled={loading}
                            className="h-6 w-6 p-0"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                ))}
                <div className="flex gap-2 mt-2">
                    <Input
                        placeholder="Adicionar item..."
                        value={newItemText}
                        onChange={(e) => setNewItemText(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                addItem();
                            }
                        }}
                        disabled={loading}
                    />
                    <Button
                        onClick={addItem}
                        disabled={loading || !newItemText.trim()}
                        size="sm"
                    >
                        <Plus className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Modal para salvar modelo de checklist */}
            <Dialog open={isSaveTemplateModalOpen} onOpenChange={(open) => {
                setIsSaveTemplateModalOpen(open);
                if (!open) {
                    setTemplateName('');
                }
            }}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Salvar modelo de checklist</DialogTitle>
                        <DialogDescription>
                            Dê um nome para este conjunto de itens para reutilizá-lo em outros trabalhos.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 pt-2">
                        <Label htmlFor="checklist-template-name" className="text-sm font-medium">
                            Nome do modelo
                        </Label>
                        <Input
                            id="checklist-template-name"
                            placeholder="Ex: Checklist padrão de ensaio"
                            value={templateName}
                            onChange={(e) => setTemplateName(e.target.value)}
                            disabled={loading}
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setIsSaveTemplateModalOpen(false);
                                setTemplateName('');
                            }}
                            disabled={loading}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            onClick={confirmSaveTemplate}
                            disabled={loading || !templateName.trim()}
                        >
                            {loading ? 'Salvando...' : 'Salvar modelo'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

/* ----------------------------- ATTACHMENTS COMPONENT ----------------------------- */
function AttachmentsSection({ workId, initialAttachments }: { workId: string; initialAttachments: WorkAttachment[] }) {
    const [attachments, setAttachments] = useState<WorkAttachment[]>(initialAttachments);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (workId && workId !== 'new') {
            loadAttachments();
        }
    }, [workId]);

    const loadAttachments = async () => {
        if (workId === 'new') return;
        try {
            const res = await fetch(`/api/works/${workId}/attachments`);
            if (res.ok) {
                const data = await res.json();
                setAttachments(data);
            }
        } catch (error) {
            console.error('Erro ao carregar anexos:', error);
        }
    };

    const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        if (workId === 'new') {
            alert('Salve o trabalho primeiro antes de adicionar anexos.');
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            Array.from(files).forEach((file) => {
                formData.append('files', file);
            });

            const res = await fetch(`/api/works/${workId}/attachments`, {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                const data = await res.json();
                setAttachments([...attachments, ...data.attachments]);
            } else {
                alert('Erro ao fazer upload dos anexos.');
            }
        } catch (error) {
            console.error('Erro ao fazer upload:', error);
            alert('Erro ao fazer upload dos anexos.');
        } finally {
            setUploading(false);
            if (e.target) {
                e.target.value = '';
            }
        }
    };

    const deleteAttachment = async (attachmentId: number) => {
        if (workId === 'new') {
            setAttachments(attachments.filter((a) => a.id !== attachmentId));
            return;
        }

        if (!confirm('Tem certeza que deseja excluir este anexo?')) return;

        try {
            const res = await fetch(`/api/works/${workId}/attachments?attachmentId=${attachmentId}`, {
                method: 'DELETE',
            });
            if (res.ok) {
                setAttachments(attachments.filter((a) => a.id !== attachmentId));
            }
        } catch (error) {
            console.error('Erro ao deletar anexo:', error);
            alert('Erro ao deletar anexo.');
        }
    };

    const formatFileSize = (bytes?: number) => {
        if (!bytes) return '';
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    return (
        <div className="space-y-2">
            <Label className="text-sm font-medium">Anexos</Label>
            <div className="border rounded-lg p-4 space-y-2">
                {attachments.length > 0 && (
                    <div className="space-y-2">
                        {attachments.map((attachment, index) => (
                            <div
                                key={attachment.id ?? `attachment-${index}`}
                                className="flex items-center justify-between p-2 bg-muted rounded"
                            >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <File className="h-4 w-4 flex-shrink-0" />
                                    <a
                                        href={attachment.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-sm text-primary hover:underline truncate"
                                    >
                                        {attachment.filename}
                                    </a>
                                    {attachment.fileSize && (
                                        <span className="text-xs text-muted-foreground">
                                            ({formatFileSize(attachment.fileSize)})
                                        </span>
                                    )}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => deleteAttachment(attachment.id)}
                                    className="h-6 w-6 p-0"
                                >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
                <div>
                    <input
                        type="file"
                        multiple
                        onChange={handleFileUpload}
                        disabled={uploading || workId === 'new'}
                        className="hidden"
                        ref={fileInputRef}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            if (workId === 'new') {
                                alert('Salve o trabalho primeiro antes de adicionar anexos.');
                                return;
                            }
                            fileInputRef.current?.click();
                        }}
                        disabled={uploading || workId === 'new'}
                        className="w-full"
                    >
                        <Upload className="h-4 w-4 mr-2" />
                        {uploading ? 'Enviando...' : 'Adicionar Anexos'}
                    </Button>
                </div>
            </div>
        </div>
    );
}

/* ----------------------------- FORM COMPONENT ----------------------------- */
function WorkForm({ initial, onSubmit, freelancers, clients, onCancel }: WorkFormProps) {
    const [form, setForm] = useState<Work>(
        initial ?? {
            id: 'new',
            title: '',
            client: '',
            clientId: undefined,
            date: '',
            status: 'aberta',
            details: '',
            urgency: 'Média',
            difficulty: 'Média',
            freelancerResponsible: '',
            technicalDescription: '',
            observation: '',
            location: '',
        }
    );

    const handleInputChange = (
        e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setForm((prev) => ({ ...prev, [e.target.id]: e.target.value } as Work));
    };

    const handleSelectChange = (field: keyof Work) => (value: string) => {
        if (field === 'status') {
            setForm(
                (prev) => ({ ...prev, status: value as WorkStatus } as Work)
            );
        } else {
            setForm((prev) => ({ ...prev, [field]: value } as Work));
        }
    };

    return (
        <div className="space-y-5">
            {/* Título */}
            <div className="space-y-2">
                <Label htmlFor="title" className="text-sm font-medium">
                    Título <span className="text-red-500">*</span>
                </Label>
            <Input
                id="title"
                    placeholder="Digite o título do trabalho"
                value={form.title}
                onChange={handleInputChange}
                    required
                />
            </div>

            {/* Cliente */}
            <div className="space-y-2">
                <Label htmlFor="client" className="text-sm font-medium">
                    Cliente
                </Label>
                <Select
                    value={form.clientId?.toString() || "0"}
                    onValueChange={(value) => {
                        const clientId = value === "0" ? undefined : Number(value);
                        const selectedClient = clients.find((c) => c.id === clientId);
                        setForm((prev) => ({
                            ...prev,
                            clientId: clientId,
                            client: selectedClient?.name || '',
                        }));
                    }}
                >
                    <SelectTrigger id="client">
                        <SelectValue placeholder="Selecione o cliente (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="0">Nenhum</SelectItem>
                        {clients.map((c) => (
                            <SelectItem key={`client-${c.id}`} value={c.id.toString()}>
                                {c.name} ({c.email})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Data */}
            <div className="space-y-2">
                <Label htmlFor="date" className="text-sm font-medium">
                    Prazo de Entrega
                </Label>
            <Input
                id="date"
                    type="date"
                value={form.date}
                onChange={handleInputChange}
            />
            </div>

            {/* Localização */}
            <div className="space-y-2">
                <Label htmlFor="location" className="text-sm font-medium">
                    Localização <span className="text-red-500">*</span>
                </Label>
                <AddressInput
                    id="location"
                    value={form.location || ''}
                    onChange={(value) => setForm((prev) => ({ ...prev, location: value } as Work))}
                    placeholder="Endereço completo onde ocorrerá o trabalho"
                    required
                />
            </div>

            {/* Urgência, Dificuldade e Status em Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="urgency" className="text-sm font-medium">
                        Urgência
                    </Label>
                <Select
                    value={form.urgency}
                    onValueChange={handleSelectChange('urgency')}
                >
                        <SelectTrigger id="urgency">
                            <SelectValue placeholder="Selecione a urgência" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Baixa">Baixa</SelectItem>
                            <SelectItem value="Média">Média</SelectItem>
                            <SelectItem value="Alta">Alta</SelectItem>
                    </SelectContent>
                </Select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="difficulty" className="text-sm font-medium">
                        Dificuldade
                    </Label>
                <Select
                    value={form.difficulty}
                    onValueChange={handleSelectChange('difficulty')}
                >
                        <SelectTrigger id="difficulty">
                            <SelectValue placeholder="Selecione a dificuldade" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Fácil">Fácil</SelectItem>
                        <SelectItem value="Média">Média</SelectItem>
                        <SelectItem value="Difícil">Difícil</SelectItem>
                    </SelectContent>
                </Select>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="status" className="text-sm font-medium">
                        Status
                    </Label>
                <Select
                    value={form.status}
                    onValueChange={handleSelectChange('status')}
                >
                        <SelectTrigger id="status">
                            <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                        {statusOptions.map((status) => (
                            <SelectItem key={status} value={status}>
                                {status.charAt(0).toUpperCase() +
                                    status.slice(1)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                </div>
            </div>

            {/* Freelancer */}
            <div className="space-y-2">
                <Label htmlFor="freelancer" className="text-sm font-medium">
                    Freelancer Responsável
                </Label>
            <Select
                    value={form.freelancerResponsible || "0"}
                    onValueChange={(value) => {
                        handleSelectChange('freelancerResponsible')(value === "0" ? "" : value);
                    }}
                >
                    <SelectTrigger id="freelancer">
                        <SelectValue placeholder="Selecione o freelancer (opcional)" />
                </SelectTrigger>
                <SelectContent>
                        <SelectItem value="0">Nenhum</SelectItem>
                    {freelancers.map((f) => (
                        <SelectItem key={`freelancer-${f.id}`} value={f.name}>
                            {f.name} ({f.email})
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            </div>

            {/* Descrição */}
            <div className="space-y-2">
                <Label htmlFor="details" className="text-sm font-medium">
                    Descrição do Projeto
                </Label>
            <Textarea
                id="details"
                    placeholder="Descreva os detalhes do projeto..."
                value={form.details}
                onChange={handleInputChange}
                    rows={4}
                />
            </div>

            {/* Descrição Técnica */}
            <div className="space-y-2">
                <Label htmlFor="technicalDescription" className="text-sm font-medium">
                    Descrição Técnica
                </Label>
            <Textarea
                id="technicalDescription"
                    placeholder="Informações técnicas para o freelancer..."
                value={form.technicalDescription}
                onChange={handleInputChange}
                    rows={4}
                />
            </div>

            {/* Observações */}
            <div className="space-y-2">
                <Label htmlFor="observation" className="text-sm font-medium">
                    Observações Internas
                </Label>
            <Textarea
                id="observation"
                    placeholder="Observações adicionais (não visíveis para o freelancer)..."
                value={form.observation}
                onChange={handleInputChange}
                    rows={3}
                />
            </div>

            {/* Checklist */}
            <ChecklistSection 
                workId={form.id} 
                initialItems={form.checklistItems || []}
                onItemsChange={(items) => {
                    setForm((prev) => ({ ...prev, checklistItems: items }));
                }}
            />

            {/* Anexos */}
            <AttachmentsSection workId={form.id} initialAttachments={form.attachments || []} />

            {/* Botões */}
            <div className="flex gap-2 pt-2">
                <Button
                    variant="outline"
                    onClick={() => {
                        if (onCancel) {
                            onCancel();
                        }
                    }}
                    className="flex-1"
                >
                    Cancelar
                </Button>
            <Button
                onClick={() => onSubmit(form)}
                className="flex-1"
            >
                Salvar Alterações
            </Button>
            </div>
        </div>
    );
}

// ----------------------------------------------------
// FUNÇÃO PRINCIPAL: WORKS
// ----------------------------------------------------
export default function Works() {
    const [works, setWorks] = useState<Work[]>([]);
    const [selectedWork, setSelectedWork] = useState<Work | null>(null);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [freelancers, setFreelancers] = useState<FreelancerOption[]>([]);
    const [clients, setClients] = useState<ClientOption[]>([]);

    // Filtros
    const [selectedUrgency, setSelectedUrgency] = useState('Todas');
    const [selectedDifficulty, setSelectedDifficulty] = useState('Todas');
    const [selectedStatus, setSelectedStatus] = useState('Todas');
    const [sortBy, setSortBy] = useState('newest'); // newest, oldest, title-asc, title-desc, status, urgency, difficulty

    const loadFreelancers = async () => {
        try {
            const res = await fetch('/api/freelancers');
            if (!res.ok) {
                console.error('Erro carregando freelancers');
                return;
            }
            const data = await res.json();
            const freelancersData: FreelancerOption[] = data
                .map((f: any) => ({
                    id: f.id,
                    name: f.user?.name || '',
                    email: f.user?.email || '',
                }))
                .filter((f: FreelancerOption) => f.name); // Remove freelancers sem nome
            setFreelancers(freelancersData);
        } catch (err) {
            console.error('Erro ao carregar freelancers:', err);
        }
    };

    const loadClients = async () => {
        try {
            const res = await fetch('/api/clients');
            if (!res.ok) {
                console.error('Erro carregando clientes');
                return;
            }
            const data = await res.json();
            const clientsData: ClientOption[] = data
                .map((c: any) => ({
                    id: c.id,
                    name: c.name || '',
                    email: c.email || '',
                }))
                .filter((c: ClientOption) => c.name && c.email); // Remove clientes sem nome ou email
            setClients(clientsData);
        } catch (err) {
            console.error('Erro ao carregar clientes:', err);
        }
    };

    const loadWorks = async () => {
        try {
            setLoading(true);

            const res = await fetch('/api/works');

            if (!res.ok) {
                console.error('Erro carregando works');
                return;
            }

            const data = await res.json();

            const normalized = data.map((w: any) => ({
                id: w.id.toString(),
                title: w.title,
                client: w.user?.name || w.client || 'Cliente Desconhecido',
                clientId: w.userId || undefined,
                date: w.dueDate,
                status: normalizeStatusFromDB(w.status),
                urgency: w.urgency,
                difficulty: w.difficulty,
                details: w.details ?? '',
                observation: w.observation ?? '',
                technicalDescription: w.technicalDescription ?? '',
                location: w.location ?? '',
                freelancerResponsible: w.freelancer?.user.name ?? '',
                checklistItems: w.checklistItems || [],
                attachments: w.attachments || [],
            }));

            setWorks(normalized);
        } catch (err) {
            console.error('Erro no loadWorks:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadWorks();
        loadFreelancers();
        loadClients();
    }, []);

    // Função unificada de submit (criação e edição)
    const handleSubmit = async (formData: Work, closeModal: boolean = true) => {
        try {
        if (formData.id === 'new') {
            // Criação
            const payload = {
                ...formData,
                userId: formData.clientId || null,
                id: Date.now().toString(),
            };
                const res = await fetch('/api/works', {
                method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
                if (!res.ok) {
                    const errorData = await res.json();
                    throw new Error(errorData.error || 'Erro ao criar trabalho.');
                }
                
                const newWork = await res.json();
                const workId = newWork.id.toString();
                
                // Salvar checklist se houver itens
                if (formData.checklistItems && formData.checklistItems.length > 0) {
                    try {
                        await fetch(`/api/works/${workId}/checklist`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ items: formData.checklistItems }),
                        });
                    } catch (err) {
                        console.error('Erro ao salvar checklist:', err);
                    }
                }
                toast.success('Trabalho criado com sucesso!');
        } else {
            // Edição
            // Converter freelancerResponsible (nome) para freelancerId (ID)
            let freelancerId = null;
            if (formData.freelancerResponsible) {
                const selectedFreelancer = freelancers.find(
                    (f) => f.name === formData.freelancerResponsible
                );
                if (selectedFreelancer) {
                    freelancerId = selectedFreelancer.id;
                }
            }

            const payload = {
                ...formData,
                freelancerId: freelancerId,
                userId: formData.clientId || null, // Adicionar userId ao payload de edição
            };

                const res = await fetch(`/api/works/${formData.id}`, {
                method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
                if (!res.ok) {
                    const errorData = await res.json();
                    throw new Error(errorData.message || 'Erro ao atualizar trabalho.');
                }
                
                // A API PUT já retorna o trabalho atualizado com freelancer incluído
                const updatedWork = await res.json();
                // Normalizar o trabalho atualizado
                const normalized = {
                    ...updatedWork,
                    id: updatedWork.id.toString(),
                    date: updatedWork.dueDate || updatedWork.date || '',
                    status: normalizeStatusFromDB(updatedWork.status),
                    client: updatedWork.user?.name || updatedWork.client || 'Cliente Desconhecido',
                    clientId: updatedWork.userId || undefined,
                    freelancerResponsible: updatedWork.freelancer?.user?.name ?? '',
                    location: updatedWork.location ?? '',
                    checklistItems: updatedWork.checklistItems || [],
                    attachments: updatedWork.attachments || [],
                };
                setSelectedWork(normalized);
                toast.success('Trabalho atualizado com sucesso!');
        }
        await loadWorks();
            
        setIsEditing(false);
            if (closeModal) {
        setIsViewModalOpen(false);
            }
        } catch (error: any) {
            console.error('Erro ao salvar trabalho:', error);
            toast.error(error.message || 'Erro ao salvar trabalho.');
        }
    };

    // NOVA FUNÇÃO: Altera o status do trabalho e envia a atualização para a API
    const handleStatusChange = async (
        workId: string,
        newStatus: WorkStatus
    ) => {
        const workToUpdate = works.find((w) => w.id === workId);
        if (!workToUpdate) return;

        try {
            // Atualiza apenas o status na API
            const res = await fetch(`/api/works/${workId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ message: 'Erro desconhecido' }));
                console.error('Erro ao atualizar status:', errorData);
                alert(`Erro ao atualizar status: ${errorData.message || 'Erro desconhecido'}`);
                return;
            }

            // Recarrega os dados da API para garantir consistência
            await loadWorks();
        } catch (error: any) {
            console.error('Erro ao atualizar status:', error);
            alert(`Erro ao atualizar status: ${error.message || 'Erro de conexão'}`);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir este trabalho?')) {
            return;
        }

        try {
            const res = await fetch(`/api/works/${id}`, { method: 'DELETE' });
            
            if (!res.ok) {
                const error = await res.json().catch(() => ({ message: 'Erro ao excluir trabalho' }));
                alert(error.message || 'Erro ao excluir trabalho');
                return;
            }

            // Atualiza a lista localmente removendo o item excluído
            setWorks((prevWorks) => prevWorks.filter((w) => w.id !== id));
            toast.success('Trabalho excluído com sucesso!');
        } catch (error) {
            console.error('Erro ao excluir trabalho:', error);
            toast.error('Erro ao excluir trabalho. Tente novamente.');
        }
    };

    const getUrgencyColor = (urgency: Work['urgency']) => {
        switch (urgency) {
            case 'Alta':
                return 'text-red-600 font-semibold';
            case 'Média':
                return 'text-yellow-600 font-semibold';
            case 'Baixa':
                return 'text-green-600 font-semibold';
            default:
                return 'text-gray-600';
        }
    };

    const getDifficultyColor = (difficulty: Work['difficulty']) => {
        switch (difficulty) {
            case 'Difícil':
                return 'text-red-600 font-semibold';
            case 'Média':
                return 'text-yellow-600 font-semibold';
            case 'Fácil':
                return 'text-green-600 font-semibold';
            default:
                return 'text-gray-600';
        }
    };

    // Filtros e Ordenação
    const filteredWorks = useMemo(() => {
        const parseDate = (str: string | undefined): number => {
            if (!str || typeof str !== 'string' || !str.includes('/')) {
                return 0;
            }
            const [d, m, y] = str.split('/').map(Number);
            if (isNaN(d) || isNaN(m) || isNaN(y)) {
                return 0;
            }
            return new Date(y, m - 1, d).getTime();
        };

        const normalizeStatusForComparison = (status: string): string => {
            return status
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/_/g, ' ')
                .trim();
        };

        const filtered = works.filter((work) => {
            const u =
                selectedUrgency === 'Todas' || work.urgency === selectedUrgency;
            const d =
                selectedDifficulty === 'Todas' ||
                work.difficulty === selectedDifficulty;
            const s =
                selectedStatus === 'Todas' || 
                normalizeStatusForComparison(work.status) === normalizeStatusForComparison(selectedStatus);
            return u && d && s;
        });

        // Ordenação
        return filtered.sort((a, b) => {
            switch (sortBy) {
                case 'newest':
                    return parseDate(b.date) - parseDate(a.date);
                case 'oldest':
                    return parseDate(a.date) - parseDate(b.date);
                case 'title-asc':
                    return a.title.localeCompare(b.title);
                case 'title-desc':
                    return b.title.localeCompare(a.title);
                case 'status':
                    return a.status.localeCompare(b.status);
                case 'urgency':
                    const urgencyOrder = { 'Alta': 3, 'Média': 2, 'Baixa': 1 };
                    return (urgencyOrder[b.urgency as keyof typeof urgencyOrder] || 0) - 
                           (urgencyOrder[a.urgency as keyof typeof urgencyOrder] || 0);
                case 'difficulty':
                    const difficultyOrder = { 'Difícil': 3, 'Média': 2, 'Fácil': 1 };
                    return (difficultyOrder[b.difficulty as keyof typeof difficultyOrder] || 0) - 
                           (difficultyOrder[a.difficulty as keyof typeof difficultyOrder] || 0);
                default:
                    return parseDate(b.date) - parseDate(a.date);
            }
        });
    }, [works, selectedUrgency, selectedDifficulty, selectedStatus, sortBy]);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const handleCreateWork = async (data: any) => {
        try {
            // O ModalAddWork já envia freelancerId corretamente
            // Apenas garantir que seja um número ou null
            const payload = {
                title: data.title,
                client: data.client || '',
                dueDate: data.dueDate || data.date || '',
                urgency: data.urgency || 'Média',
                difficulty: data.difficulty || 'Média',
                details: data.details || '',
                technicalDescription: data.technicalDescription || '',
                observation: data.observation || '',
                location: data.location || '',
                freelancerId: data.freelancerId ? Number(data.freelancerId) : null,
                userId: data.userId || data.clientId || null,
            };

            const res = await fetch('/api/works', {
            method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ error: 'Erro desconhecido' }));
                alert(`Erro ao criar trabalho: ${errorData.error || 'Erro desconhecido'}`);
                return;
            }

            await loadWorks(); // recarrega lista
            setIsAddModalOpen(false); // fecha o modal
        } catch (error: any) {
            console.error('Erro ao criar trabalho:', error);
            alert(`Erro ao criar trabalho: ${error.message || 'Erro de conexão'}`);
        }
    };

    return (
        <div className="flex min-h-screen bg-white">
            <Sidebar />
            <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
                <h1 className="text-4xl font-extrabold text-center mb-6">
                    Meus Trabalhos
                </h1>

                {/* ----------------------------- BARRA DE FILTROS ----------------------------- */}
                {/* ----------------------------- BARRA DE FILTROS + BOTÃO ----------------------------- */}
                <div className="flex flex-wrap justify-between items-center py-4 gap-4">
                    {/* Filtros */}
                    <div className="flex flex-wrap gap-4 items-center">
                        {/* Status */}
                        <div className="flex items-center space-x-2">
                            <span className="text-gray-700">Status:</span>
                            <Select
                                onValueChange={setSelectedStatus}
                                value={selectedStatus}
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todas">Todas</SelectItem>
                                    <SelectItem value="aberta">Aberta</SelectItem>
                                    <SelectItem value="pendente">Pendente</SelectItem>
                                    <SelectItem value="em andamento">Em Andamento</SelectItem>
                                    <SelectItem value="concluída">Concluída</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Urgência */}
                        <div className="flex items-center space-x-2">
                            <span className="text-gray-700">Urgência:</span>
                            <Select
                                onValueChange={setSelectedUrgency}
                                value={selectedUrgency}
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todas">Todas</SelectItem>
                                    <SelectItem value="Alta">Alta</SelectItem>
                                    <SelectItem value="Média">Média</SelectItem>
                                    <SelectItem value="Baixa">Baixa</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Dificuldade */}
                        <div className="flex items-center space-x-2">
                            <span className="text-gray-700">Dificuldade:</span>
                            <Select
                                onValueChange={setSelectedDifficulty}
                                value={selectedDifficulty}
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Todas">Todas</SelectItem>
                                    <SelectItem value="Fácil">Fácil</SelectItem>
                                    <SelectItem value="Média">Média</SelectItem>
                                    <SelectItem value="Difícil">
                                        Difícil
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Ordenação */}
                        <div className="flex items-center space-x-2">
                            <span className="text-gray-700">Ordenar por:</span>
                            <Select
                                onValueChange={setSortBy}
                                value={sortBy}
                            >
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Ordenar" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="newest">Data (Mais Recente)</SelectItem>
                                    <SelectItem value="oldest">Data (Mais Antiga)</SelectItem>
                                    <SelectItem value="title-asc">Título (A-Z)</SelectItem>
                                    <SelectItem value="title-desc">Título (Z-A)</SelectItem>
                                    <SelectItem value="status">Status</SelectItem>
                                    <SelectItem value="urgency">Urgência</SelectItem>
                                    <SelectItem value="difficulty">Dificuldade</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Botão alinhado à direita */}
                    <Button
                        onClick={() => setIsAddModalOpen(true)}
                    >
                        Novo Trabalho
                    </Button>

                    <ModalAddWork
                        open={isAddModalOpen}
                        onClose={() => setIsAddModalOpen(false)}
                        onSave={handleCreateWork}
                    />
                </div>


                {/* ----------------------------- LISTAGEM EM GRID DE 2 COLUNAS ----------------------------- */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4">
                    {loading ? (
                        <div className="col-span-full flex justify-center py-20">
                            <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent" />
                        </div>
                    ) : works.length === 0 ? (
                        <p className="col-span-full text-center">
                            Nenhum trabalho cadastrado.
                        </p>
                    ) : filteredWorks.length === 0 ? (
                        <p className="col-span-full text-center">
                            Nenhum trabalho encontrado com os filtros selecionados.
                        </p>
                    ) : (
                        filteredWorks.map((work) => {
                            const getStatusBadgeClass = (status: string) => {
                                const statusLower = status.toLowerCase();
                                if (statusLower === 'concluída' || statusLower === 'concluida') {
                                    return 'bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:text-emerald-400 dark:border-emerald-500/30';
                                }
                                if (statusLower === 'em andamento' || statusLower === 'emandamento') {
                                    return 'bg-blue-500/10 text-blue-700 border-blue-200 dark:text-blue-400 dark:border-blue-500/30';
                                }
                                if (statusLower === 'pendente') {
                                    return 'bg-amber-500/10 text-amber-700 border-amber-200 dark:text-amber-400 dark:border-amber-500/30';
                                }
                                return 'bg-slate-500/10 text-slate-700 border-slate-200 dark:text-slate-400 dark:border-slate-500/30';
                            };

                            const getUrgencyBadgeClass = (urgency: string) => {
                                if (urgency === 'Alta') return 'bg-red-500/10 text-red-700 border-red-200 dark:text-red-400 dark:border-red-500/30';
                                if (urgency === 'Média') return 'bg-orange-500/10 text-orange-700 border-orange-200 dark:text-orange-400 dark:border-orange-500/30';
                                return 'bg-green-500/10 text-green-700 border-green-200 dark:text-green-400 dark:border-green-500/30';
                            };

                            const getDifficultyBadgeClass = (difficulty: string) => {
                                if (difficulty === 'Difícil' || difficulty === 'Alta') return 'bg-red-500/10 text-red-700 border-red-200 dark:text-red-400 dark:border-red-500/30';
                                if (difficulty === 'Média') return 'bg-orange-500/10 text-orange-700 border-orange-200 dark:text-orange-400 dark:border-orange-500/30';
                                return 'bg-green-500/10 text-green-700 border-green-200 dark:text-green-400 dark:border-green-500/30';
                            };

                            return (
                                <Card
                                    key={work.id}
                                    className="group relative overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all duration-300 hover:shadow-md hover:shadow-primary/5 hover:-translate-y-0.5"
                                >
                                    {/* Gradient accent bar */}
                                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                                    <CardHeader className="pb-4">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 space-y-2 min-w-0">
                                                <CardTitle className="text-xl font-bold text-foreground leading-tight pr-2">
                                                    {work.title}
                                                </CardTitle>
                                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                    <UserCircle className="h-4 w-4 shrink-0" />
                                                    <span className="truncate">{work.client}</span>
                                                </div>
                                            </div>
                                            <Badge
                                                variant="outline"
                                                className={`shrink-0 border font-medium ${getStatusBadgeClass(work.status)}`}
                                            >
                                                {work.status.charAt(0).toUpperCase() + work.status.slice(1)}
                                            </Badge>
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-4 pb-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 shrink-0">
                                                    <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">
                                                        Prazo
                                                    </p>
                                                    <p className="text-sm font-semibold text-foreground truncate">
                                                        {work.date || 'Não definido'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                                                    <User className="h-5 w-5 text-primary" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">
                                                        Freelancer
                                                    </p>
                                                    <p className="text-sm font-semibold text-foreground truncate">
                                                        {work.freelancerResponsible || 'Não atribuído'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <Badge
                                                variant="outline"
                                                className={`border font-medium ${getUrgencyBadgeClass(work.urgency)}`}
                                            >
                                                <AlertCircle className="h-3 w-3 mr-1.5" />
                                                Urgência: {work.urgency}
                                            </Badge>
                                            <Badge
                                                variant="outline"
                                                className={`border font-medium ${getDifficultyBadgeClass(work.difficulty)}`}
                                            >
                                                <Target className="h-3 w-3 mr-1.5" />
                                                Dificuldade: {work.difficulty}
                                            </Badge>
                                        </div>
                                    </CardContent>

                                    <CardFooter className="flex items-center justify-between gap-3 pt-4 border-t bg-muted/30">
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="gap-2"
                                                onClick={() => {
                                                    setSelectedWork(work);
                                                    setIsViewModalOpen(true);
                                                }}
                                            >
                                                <Eye className="h-4 w-4" />
                                                Ver
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
                                                onClick={() => handleDelete(work.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Excluir
                                            </Button>
                                        </div>

                                        <Select
                                            value={work.status}
                                            onValueChange={(v) =>
                                                handleStatusChange(
                                                    work.id,
                                                    v as WorkStatus
                                                )
                                            }
                                        >
                                            <SelectTrigger className="w-[160px] h-9">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {statusOptions.map((status) => (
                                                    <SelectItem
                                                        key={status}
                                                        value={status}
                                                    >
                                                        {status.charAt(0).toUpperCase() + status.slice(1)}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </CardFooter>
                                </Card>
                            );
                        })
                    )}
                </div>

                {/* Modal de Leitura/Edição */}
                {selectedWork && (
                    <Dialog
                        open={isViewModalOpen}
                        onOpenChange={setIsViewModalOpen}
                    >
                        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0">
                            <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0 border-b">
                                <DialogTitle className="text-2xl">
                                    {isEditing ? 'Editar Trabalho' : 'Detalhes do Trabalho'}
                                </DialogTitle>
                            </DialogHeader>

                            <div className="px-6 py-4 overflow-y-auto flex-1">
                            {isEditing ? (
                                <WorkForm
                                    initial={selectedWork}
                                        onSubmit={async (formData) => {
                                            await handleSubmit(formData, false);
                                        }}
                                        onCancel={() => setIsEditing(false)}
                                    freelancers={freelancers}
                                    clients={clients}
                                />
                            ) : (
                                    <WorkView 
                                        work={selectedWork}
                                        onEdit={() => setIsEditing(true)}
                                    />
                                )}
                            </div>

                            {!isEditing && (
                                <div className="px-6 pb-6 pt-4 flex gap-2 flex-shrink-0 border-t">
                                    <Button
                                        variant="outline"
                                        onClick={() => setIsViewModalOpen(false)}
                                        className="flex-1"
                                    >
                                        Fechar
                                    </Button>
                                    <Button
                                        onClick={() => setIsEditing(true)}
                                        className="flex-1 bg-primary text-primary-foreground"
                                    >
                                        Editar Trabalho
                                    </Button>
                                </div>
                            )}
                        </DialogContent>
                    </Dialog>
                )}
            </main>
        </div>
    );
}
