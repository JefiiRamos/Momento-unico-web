"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import Sidebarfreela from "../sidebarfreela/page";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Search, MoreHorizontal } from "lucide-react";
import Sidebar from "../sidebar/page";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function NotaFiscalFreelaPage() {
  const [clientName, setClientName] = useState("");
  const [clientDoc, setClientDoc] = useState(""); // CNPJ/CPF
  const [serviceDescription, setServiceDescription] = useState("");
  const [value, setValue] = useState("");
  const [issueDate, setIssueDate] = useState("");

  // Mock data for the invoice list
  const invoices = [
    {
      number: "NF-001",
      client: "Tech Solutions Ltda.",
      date: "15/07/2024",
      value: "1500.00",
      status: "Paga",
    },
    {
      number: "NF-002",
      client: "Inovação Digital S.A.",
      date: "10/07/2024",
      value: "2200.00",
      status: "Paga",
    },
    {
      number: "NF-003",
      client: "Imobiliária Prime",
      date: "05/07/2024",
      value: "850.00",
      status: "Pendente",
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Aqui você implementaria a lógica para enviar os dados da nota fiscal
    // Por exemplo, para uma API ou para gerar um PDF.
    console.log({
      clientName,
      clientDoc,
      serviceDescription,
      value,
      issueDate,
    });
    toast.success("Nota Fiscal simulada emitida! Verifique o console para os dados.");
    // Resetar formulário
    setClientName("");
    setClientDoc("");
    setServiceDescription("");
    setValue("");
    setIssueDate("");
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground text-center">Notas Fiscais</h1>

        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Pesquisar por número..." className="pl-10 w-full sm:w-auto" />
            </div>
            <Input type="date" className="w-full sm:w-auto" />
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Incluir Nota Fiscal</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Emitir Nova Nota Fiscal</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="grid gap-6 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="clientName">Nome do Cliente</Label>
                  <Input
                    id="clientName"
                    placeholder="Nome completo ou Razão Social"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="clientDoc">CNPJ/CPF do Cliente (opcional)</Label>
                  <Input
                    id="clientDoc"
                    placeholder="Ex: 00.000.000/0000-00 ou 000.000.000-00"
                    value={clientDoc}
                    onChange={(e) => setClientDoc(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="serviceDescription">Descrição do Serviço</Label>
                  <Textarea
                    id="serviceDescription"
                    placeholder="Ex: Ensaio fotográfico corporativo para empresa X"
                    value={serviceDescription}
                    onChange={(e) => setServiceDescription(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="value">Valor (R$)</Label>
                    <Input
                      id="value"
                      type="number"
                      placeholder="0.00"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="issueDate">Data de Emissão</Label>
                    <Input
                      id="issueDate"
                      type="date"
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">Emitir Nota</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Invoice List */}
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Emissões</CardTitle>
            <CardDescription>Visualize e gerencie todas as suas notas fiscais emitidas.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>
                    <span className="sr-only">Ações</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice) => (
                  <TableRow key={invoice.number}>
                    <TableCell className="font-medium">{invoice.number}</TableCell>
                    <TableCell>{invoice.client}</TableCell>
                    <TableCell>{invoice.date}</TableCell>
                    <TableCell>R$ {invoice.value}</TableCell>
                    <TableCell className={invoice.status === 'Paga' ? 'text-green-500' : 'text-yellow-500'}>{invoice.status}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Abrir menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Ações</DropdownMenuLabel>
                          <DropdownMenuItem>Ver detalhes</DropdownMenuItem>
                          <DropdownMenuItem>Baixar PDF</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-500">Excluir</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}