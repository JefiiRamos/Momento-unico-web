"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import Sidebarclient from "../sidebarclient/page";

export default function NotaFiscalFreelaPage() {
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

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebarclient />
      <main className="flex-1 container mx-auto px-4 py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground text-center">Minhas Notas Fiscais</h1>

        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Pesquisar por número..." className="pl-10 w-full sm:w-auto" />
            </div>
            <Input type="date" className="w-full sm:w-auto" />
          </div>          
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
                          <DropdownMenuItem>Ver detalhes</DropdownMenuItem>
                          <DropdownMenuItem>Baixar PDF</DropdownMenuItem>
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