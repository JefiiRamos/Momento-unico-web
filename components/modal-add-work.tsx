import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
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
import { useEffect, useState } from 'react';

interface Freelancer {
    id: string;
    user: {
        name: string;
        id: string;
    };
}

interface ModalAddWorkProps {
    open: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
}

export default function ModalAddWork({
    open,
    onClose,
    onSave,
}: ModalAddWorkProps) {
    const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
    const [form, setForm] = useState<any>({
        title: '',
        client: '',
        date: '',
        urgency: 'Média',
        difficulty: 'Média',
        details: '',
        technicalDescription: '',
        observation: '',
        freelancerId: '',
        user: null,
    });

    // Load freelancers from API
    useEffect(() => {
        if (!open) return;
        fetch('/api/freelancers')
            .then((res) => res.json())
            .then((data) => setFreelancers(data));
    }, [open]);

    function handleChange(key: string, value: string) {
        setForm((prev: any) => ({ ...prev, [key]: value }));
    }

    function handleSubmit() {
        onSave(form);
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-xl p-6 space-y-4">
                <DialogHeader>
                    <DialogTitle>Adicionar Novo Trabalho</DialogTitle>
                </DialogHeader>

                <Input
                    placeholder="Título"
                    value={form.title}
                    onChange={(e) => handleChange('title', e.target.value)}
                />
                <Input
                    placeholder="Cliente"
                    value={form.client}
                    onChange={(e) => handleChange('client', e.target.value)}
                />

                <Input
                    type="date"
                    value={form.date}
                    onChange={(e) => handleChange('date', e.target.value)}
                />

                <Textarea
                    placeholder="Descrição"
                    value={form.details}
                    onChange={(e) => handleChange('details', e.target.value)}
                />

                {/* Technical Description */}
                <Textarea
                    placeholder="Descrição Técnica"
                    value={form.technicalDescription}
                    onChange={(e) =>
                        handleChange('technicalDescription', e.target.value)
                    }
                />

                {/* Observation */}
                <Textarea
                    placeholder="Observações"
                    value={form.observation}
                    onChange={(e) =>
                        handleChange('observation', e.target.value)
                    }
                />

                {/* Urgency */}
                <Select
                    value={form.urgency}
                    onValueChange={(v) => handleChange('urgency', v)}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Urgência" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Baixa">Baixa</SelectItem>
                        <SelectItem value="Média">Média</SelectItem>
                        <SelectItem value="Alta">Alta</SelectItem>
                    </SelectContent>
                </Select>

                {/* Difficulty */}
                <Select
                    value={form.difficulty}
                    onValueChange={(v) => handleChange('difficulty', v)}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Dificuldade" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Baixa">Baixa</SelectItem>
                        <SelectItem value="Média">Média</SelectItem>
                        <SelectItem value="Alta">Alta</SelectItem>
                    </SelectContent>
                </Select>

                {/* Freelancer Select */}
                <Select
                    value={form.freelancerId}
                    onValueChange={(v) => handleChange('freelancerId', v)}
                >
                    <SelectTrigger>
                        <SelectValue placeholder="Selecione o Freelancer" />
                    </SelectTrigger>
                    <SelectContent>
                        {freelancers.map((f) => (
                            <SelectItem key={f.id} value={f.id}>
                                {f.user?.name || 'Sem nome'}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Button
                    onClick={handleSubmit}
                    className="w-full bg-violet-600 text-white"
                >
                    Salvar
                </Button>
            </DialogContent>
        </Dialog>
    );
}
