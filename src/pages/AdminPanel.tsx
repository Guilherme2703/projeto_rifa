import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Card,
  CardBody,
  Grid,
  Badge,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Input,
  useDisclosure,
  useToast,
  useBreakpointValue,
  useColorModeValue,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Skeleton,
} from '@chakra-ui/react';
import { FiPlus ,FiDollarSign, FiEdit, FiTrash2, FiEye, FiCopy, FiFilter, FiSearch } from 'react-icons/fi';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from '../layouts/AdminLayout';
import { useAuth } from '../contexts/AuthContext';

interface Raffle {
  id: string;
  admin_id: string;
  title: string;
  description?: string;
  image_url?: string;
  ticket_price: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface Prize {
  id: string;
  raffle_id: string;
  name: string;
  description?: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

interface Ticket {
  id: string;
  raffle_id: string;
  user_id: string;
  quantity: number;
  total_paid: number;
  payment_status: 'pending' | 'paid' | 'failed';
  created_at: string;
  updated_at: string;
  app_users?: {
    id: string;
    email: string;
  };
  raffles?: {
    title: string;
  };
}

interface BuyerData {
  id: string;
  email: string;
  name: string;
  totalSpent: number;
  totalTickets: number;
  purchaseCount: number;
  raffles: Set<string>;
  tickets: Ticket[];
  firstPurchase: string;
  lastPurchase: string;
}

interface Stats {
  totalRaffles: number;
  activeRaffles: number;
  totalTickets: number;
  totalRevenue: number;
}

const AdminPanel: React.FC = () => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalRaffles: 0,
    activeRaffles: 0,
    totalTickets: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [editingRaffle, setEditingRaffle] = useState<Raffle | null>(null);
  
  // Estados para a seção de Compradores
  const [buyersFilter, setBuyersFilter] = useState({
    raffle: '',
    status: '',
    dateFrom: '',
    dateTo: '',
    search: '',
    minAmount: '',
    maxAmount: '',
    sortBy: 'totalSpent'
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [selectedBuyer, setSelectedBuyer] = useState<BuyerData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [minSpent, setMinSpent] = useState('');
  const [maxSpent, setMaxSpent] = useState('');
  const [sortBy, setSortBy] = useState<'totalSpent' | 'totalTickets' | 'purchaseCount'>('totalSpent');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isExporting, setIsExporting] = useState(false);
  const [buyerModalOpen, setBuyerModalOpen] = useState(false);

  // Estados para a seção de Relatórios
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportType, setReportType] = useState<'all' | 'sales' | 'buyers' | 'raffles'>('all');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const { isOpen: isDetailOpen, onOpen: onDetailOpen, onClose: onDetailClose } = useDisclosure();
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image_url: '',
    ticket_price: 0,
    start_date: '',
    end_date: '',
    is_active: true,
    admin_id: '',
  });
  const { isOpen, onOpen, onClose } = useDisclosure();
  const toast = useToast();
  const navigate = useNavigate();
  const { user, isAdmin, signOut } = useAuth();
  const { isOpen: isSidebarOpen, onOpen: onSidebarOpen, onClose: onSidebarClose } = useDisclosure();

  // Responsive values
  const sidebarDisplay = useBreakpointValue({ base: 'none', lg: 'block' });
  const mainMargin = useBreakpointValue({ base: 0, lg: '250px' });
  const bg = useColorModeValue('gray.50', 'gray.900');
  const cardBg = useColorModeValue('white', 'gray.800');

  useEffect(() => {
    if (!user || !isAdmin) {
      navigate('/login');
      return;
    }
    initializeData();
  }, [user, isAdmin]);

  useEffect(() => {
    initializeData();
  }, []);

  // Listener para mudanças de autenticação
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);
        
        if (event === 'SIGNED_OUT' || !session) {
          console.log('Usuário deslogado, redirecionando...');
          setTickets([]);
          setRaffles([]);
          setPrizes([]);
          navigate('/login');
        } else if (event === 'SIGNED_IN' && session) {
          console.log('Usuário logado, recarregando dados...');
          await fetchAllData();
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  const initializeData = async () => {
    try {
      // Verificar e renovar sessão se necessário
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.log('Sessão inválida, fazendo logout...');
        toast({
          title: 'Sessão Expirada',
          description: 'Sua sessão expirou. Redirecionando para login...',
          status: 'warning',
          duration: 4000,
        });
        await signOut();
        navigate('/login');
        return;
      }

      // Verificar se o token está válido fazendo uma query de teste
      try {
        const { data: testData, error: testError } = await supabase
          .from('admins')
          .select('email')
          .limit(1);
        
        if (testError) {
          console.log('Token inválido, forçando re-autenticação:', testError.message);
          toast({
            title: 'Sessão Inválida',
            description: 'Token de autenticação inválido. Faça login novamente.',
            status: 'error',
            duration: 4000,
          });
          await signOut();
          navigate('/login');
          return;
        }
      } catch (tokenError) {
        console.error('Erro ao validar token:', tokenError);
        await signOut();
        navigate('/login');
        return;
      }

      // Se a sessão está válida, carregar dados
      await fetchAllData();
    } catch (error) {
      console.error('Erro ao inicializar dados:', error);
      toast({
        title: 'Erro de autenticação',
        description: 'Sua sessão expirou. Faça login novamente.',
        status: 'error',
        duration: 5000,
      });
      await signOut();
      navigate('/login');
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchRaffles(),
        fetchPrizes(),
        fetchTickets(),
      ]);
      calculateStats();
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRaffles = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('raffles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRaffles(data || []);
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar rifas',
        description: error.message,
        status: 'error',
        duration: 3000,
      });
    }
  };

  const fetchPrizes = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('prizes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPrizes(data || []);
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar prêmios',
        description: error.message,
        status: 'error',
        duration: 3000,
      });
    }
  };

  const fetchTickets = async () => {
    try {
      setLoading(true);
      
      // Verificar se o usuário está autenticado
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        console.log('Usuário não autenticado, redirecionando...');
        toast({
          title: 'Sessão Expirada',
          description: 'Faça login novamente para acessar os dados.',
          status: 'warning',
          duration: 4000,
        });
        navigate('/login');
        return;
      }

      // Usar função RPC personalizada para contornar problemas de RLS
      console.log('Carregando tickets via função RPC...');
      const { data, error } = await supabase.rpc('get_tickets_for_admin');

      if (error) {
        console.log('Erro na função RPC:', error.message);
        
        // Se erro de permissão ou acesso negado
        if (error.message.includes('Access denied') || error.message.includes('permission denied')) {
          toast({
            title: 'Acesso Negado',
            description: 'Você não tem permissão de administrador. Faça login com uma conta admin.',
            status: 'error',
            duration: 5000,
          });
          await signOut();
          navigate('/login');
          return;
        }
        
        // Para outros erros, lançar exceção
        throw error;
      }

      // Transformar dados da RPC para formato esperado pelo componente
      const formattedTickets = (data || []).map((ticket: any) => ({
        id: ticket.id,
        user_id: ticket.user_id,
        raffle_id: ticket.raffle_id,
        quantity: ticket.quantity,
        total_paid: ticket.total_paid,
        payment_status: ticket.payment_status,
        created_at: ticket.created_at,
        updated_at: ticket.updated_at,
        app_users: {
          id: ticket.user_id,
          email: ticket.user_email
        },
        raffles: {
          title: ticket.raffle_title
        }
      }));

      console.log(`Carregados ${formattedTickets.length} tickets via RPC`);
      setTickets(formattedTickets);
      
    } catch (error: any) {
      console.error('Erro detalhado ao carregar tickets:', error);
      
      // Se erro de autenticação, forçar logout
      if (error.message && (error.message.includes('JWT') || error.message.includes('auth') || error.message.includes('permission'))) {
        toast({
          title: 'Erro de Autenticação',
          description: 'Sessão inválida. Redirecionando para login...',
          status: 'error',
          duration: 4000,
        });
        await signOut();
        navigate('/login');
        return;
      }
      
      toast({
        title: 'Erro ao carregar tickets',
        description: error.message || 'Erro desconhecido ao carregar dados',
        status: 'error',
        duration: 4000,
      });
      // Em caso de erro, definir array vazio para evitar crashes
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const totalRaffles = raffles.length;
    const activeRaffles = raffles.filter(r => r.is_active).length;
    const totalTickets = tickets.length;
    const totalRevenue = tickets.reduce((sum, ticket) => {
      const raffle = raffles.find(r => r.id === ticket.raffle_id);
      return sum + (raffle?.ticket_price || 0);
    }, 0);

    setStats({
      totalRaffles,
      activeRaffles,
      totalTickets,
      totalRevenue,
    });
  };

  // Funções de exportação para Relatórios
  const getFilteredData = () => {
    let filteredTickets = tickets;
    let filteredRaffles = raffles;
    
    // Aplicar filtros de data
    if (reportStartDate) {
      const startDate = new Date(reportStartDate);
      filteredTickets = filteredTickets.filter(ticket => 
        new Date(ticket.created_at) >= startDate
      );
      filteredRaffles = filteredRaffles.filter(raffle => 
        new Date(raffle.created_at) >= startDate
      );
    }
    
    if (reportEndDate) {
      const endDate = new Date(reportEndDate);
      endDate.setHours(23, 59, 59, 999); // Incluir o dia completo
      filteredTickets = filteredTickets.filter(ticket => 
        new Date(ticket.created_at) <= endDate
      );
      filteredRaffles = filteredRaffles.filter(raffle => 
        new Date(raffle.created_at) <= endDate
      );
    }
    
    return { filteredTickets, filteredRaffles };
  };
  
  const handleExportCSV = async () => {
    try {
      setIsGeneratingReport(true);
      const { filteredTickets, filteredRaffles } = getFilteredData();
      
      let csvContent = '';
      let filename = '';
      
      switch (reportType) {
        case 'sales':
          filename = `vendas_${new Date().toISOString().split('T')[0]}.csv`;
          csvContent = 'ID,Rifa,Comprador,Quantidade,Valor Total,Status,Data\n';
          filteredTickets.forEach(ticket => {
            const raffle = filteredRaffles.find(r => r.id === ticket.raffle_id);
            csvContent += `${ticket.id},"${raffle?.title || 'N/A'}","${ticket.app_users?.email || 'N/A'}",${ticket.quantity},${ticket.total_paid},${ticket.payment_status},${new Date(ticket.created_at).toLocaleDateString('pt-BR')}\n`;
          });
          break;
          
        case 'buyers':
          filename = `compradores_${new Date().toISOString().split('T')[0]}.csv`;
          const buyersData = filteredTickets.reduce((acc: Record<string, any>, ticket) => {
            const userId = ticket.user_id;
            const email = ticket.app_users?.email || 'Email não disponível';
            
            if (!acc[userId]) {
              acc[userId] = {
                email,
                totalSpent: 0,
                totalTickets: 0,
                purchaseCount: 0
              };
            }
            
            acc[userId].totalSpent += ticket.total_paid;
            acc[userId].totalTickets += ticket.quantity;
            acc[userId].purchaseCount += 1;
            
            return acc;
          }, {});
          
          csvContent = 'Email,Total Gasto,Total Tickets,Número de Compras\n';
          Object.values(buyersData).forEach((buyer: any) => {
            csvContent += `"${buyer.email}",${buyer.totalSpent.toFixed(2)},${buyer.totalTickets},${buyer.purchaseCount}\n`;
          });
          break;
          
        case 'raffles':
          filename = `rifas_${new Date().toISOString().split('T')[0]}.csv`;
          csvContent = 'ID,Título,Preço do Ticket,Status,Data Criação,Tickets Vendidos,Receita\n';
          filteredRaffles.forEach(raffle => {
            const raffleTickets = filteredTickets.filter(t => t.raffle_id === raffle.id);
            const ticketCount = raffleTickets.reduce((sum, t) => sum + t.quantity, 0);
            const revenue = raffleTickets.reduce((sum, t) => sum + t.total_paid, 0);
            csvContent += `${raffle.id},"${raffle.title}",${raffle.ticket_price},${raffle.is_active ? 'Ativa' : 'Inativa'},${new Date(raffle.created_at).toLocaleDateString('pt-BR')},${ticketCount},${revenue.toFixed(2)}\n`;
          });
          break;
          
        default: // 'all'
          filename = `relatorio_completo_${new Date().toISOString().split('T')[0]}.csv`;
          csvContent = 'RELATÓRIO COMPLETO\n\n';
          csvContent += 'RESUMO GERAL\n';
          csvContent += `Total de Rifas,${filteredRaffles.length}\n`;
          csvContent += `Total de Tickets,${filteredTickets.reduce((sum, t) => sum + t.quantity, 0)}\n`;
          csvContent += `Receita Total,${filteredTickets.reduce((sum, t) => sum + t.total_paid, 0).toFixed(2)}\n`;
          csvContent += `Compradores Únicos,${new Set(filteredTickets.map(t => t.user_id)).size}\n\n`;
          
          csvContent += 'VENDAS DETALHADAS\n';
          csvContent += 'ID,Rifa,Comprador,Quantidade,Valor Total,Status,Data\n';
          filteredTickets.forEach(ticket => {
            const raffle = filteredRaffles.find(r => r.id === ticket.raffle_id);
            csvContent += `${ticket.id},"${raffle?.title || 'N/A'}","${ticket.app_users?.email || 'N/A'}",${ticket.quantity},${ticket.total_paid},${ticket.payment_status},${new Date(ticket.created_at).toLocaleDateString('pt-BR')}\n`;
          });
          break;
      }
      
      // Criar e baixar arquivo CSV
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: 'CSV Exportado!',
        description: `Arquivo ${filename} foi baixado com sucesso.`,
        status: 'success',
        duration: 4000,
      });
      
    } catch (error: any) {
      toast({
        title: 'Erro na Exportação',
        description: error.message || 'Não foi possível exportar o CSV',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsGeneratingReport(false);
    }
  };
  
  const handleExportPDF = async () => {
    try {
      setIsGeneratingReport(true);
      const { filteredTickets, filteredRaffles } = getFilteredData();
      
      // Criar conteúdo HTML para PDF
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Relatório - RifaKa</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #4299e1; color: white; }
            .section-title { color: #2d3748; margin-top: 30px; margin-bottom: 15px; }
            .metric { display: inline-block; margin: 10px 20px 10px 0; }
            .metric-value { font-size: 24px; font-weight: bold; color: #2b6cb0; }
            .metric-label { font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>📊 Relatório RifaKa</h1>
            <p>Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}</p>
            ${reportStartDate || reportEndDate ? `<p>Período: ${reportStartDate ? new Date(reportStartDate).toLocaleDateString('pt-BR') : 'Início'} até ${reportEndDate ? new Date(reportEndDate).toLocaleDateString('pt-BR') : 'Hoje'}</p>` : ''}
          </div>
          
          <div class="summary">
            <h2>📈 Resumo Executivo</h2>
            <div class="metric">
              <div class="metric-value">${filteredRaffles.length}</div>
              <div class="metric-label">Rifas</div>
            </div>
            <div class="metric">
              <div class="metric-value">${filteredTickets.reduce((sum, t) => sum + t.quantity, 0)}</div>
              <div class="metric-label">Tickets Vendidos</div>
            </div>
            <div class="metric">
              <div class="metric-value">R$ ${filteredTickets.reduce((sum, t) => sum + t.total_paid, 0).toFixed(2)}</div>
              <div class="metric-label">Receita Total</div>
            </div>
            <div class="metric">
              <div class="metric-value">${new Set(filteredTickets.map(t => t.user_id)).size}</div>
              <div class="metric-label">Compradores Únicos</div>
            </div>
          </div>
          
          <h2 class="section-title">🎫 Vendas Recentes</h2>
          <table>
            <thead>
              <tr>
                <th>Rifa</th>
                <th>Comprador</th>
                <th>Quantidade</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              ${filteredTickets.slice(0, 20).map(ticket => {
                const raffle = filteredRaffles.find(r => r.id === ticket.raffle_id);
                return `
                  <tr>
                    <td>${raffle?.title || 'N/A'}</td>
                    <td>${ticket.app_users?.email || 'N/A'}</td>
                    <td>${ticket.quantity}</td>
                    <td>R$ ${ticket.total_paid.toFixed(2)}</td>
                    <td>${ticket.payment_status === 'paid' ? '✅ Pago' : ticket.payment_status === 'pending' ? '⏳ Pendente' : '❌ Falhou'}</td>
                    <td>${new Date(ticket.created_at).toLocaleDateString('pt-BR')}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
          
          <h2 class="section-title">🎯 Performance das Rifas</h2>
          <table>
            <thead>
              <tr>
                <th>Rifa</th>
                <th>Status</th>
                <th>Preço</th>
                <th>Tickets Vendidos</th>
                <th>Receita</th>
                <th>Data Criação</th>
              </tr>
            </thead>
            <tbody>
              ${filteredRaffles.map(raffle => {
                const raffleTickets = filteredTickets.filter(t => t.raffle_id === raffle.id);
                const ticketCount = raffleTickets.reduce((sum, t) => sum + t.quantity, 0);
                const revenue = raffleTickets.reduce((sum, t) => sum + t.total_paid, 0);
                return `
                  <tr>
                    <td>${raffle.title}</td>
                    <td>${raffle.is_active ? '🟢 Ativa' : '🔴 Inativa'}</td>
                    <td>R$ ${raffle.ticket_price.toFixed(2)}</td>
                    <td>${ticketCount}</td>
                    <td>R$ ${revenue.toFixed(2)}</td>
                    <td>${new Date(raffle.created_at).toLocaleDateString('pt-BR')}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </body>
        </html>
      `;
      
      // Abrir janela de impressão com conteúdo formatado
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.print();
        
        toast({
          title: 'PDF Gerado!',
          description: 'Relatório aberto para impressão/salvamento em PDF.',
          status: 'success',
          duration: 4000,
        });
      }
      
    } catch (error: any) {
      toast({
        title: 'Erro na Geração PDF',
        description: error.message || 'Não foi possível gerar o PDF',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsGeneratingReport(false);
    }
  };
  
  const handleExportExcel = async () => {
    try {
      setIsGeneratingReport(true);
      const { filteredTickets, filteredRaffles } = getFilteredData();
      
      // Criar dados estruturados para Excel (formato CSV avançado)
      let excelContent = '';
      const filename = `relatorio_excel_${new Date().toISOString().split('T')[0]}.csv`;
      
      // Cabeçalho do relatório
      excelContent += 'RELATÓRIO RIFAKA\n';
      excelContent += `Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}\n`;
      if (reportStartDate || reportEndDate) {
        excelContent += `Período: ${reportStartDate ? new Date(reportStartDate).toLocaleDateString('pt-BR') : 'Início'} até ${reportEndDate ? new Date(reportEndDate).toLocaleDateString('pt-BR') : 'Hoje'}\n`;
      }
      excelContent += '\n';
      
      // Resumo executivo
      excelContent += 'RESUMO EXECUTIVO\n';
      excelContent += `Total de Rifas,${filteredRaffles.length}\n`;
      excelContent += `Rifas Ativas,${filteredRaffles.filter(r => r.is_active).length}\n`;
      excelContent += `Total de Tickets,${filteredTickets.reduce((sum, t) => sum + t.quantity, 0)}\n`;
      excelContent += `Receita Total,R$ ${filteredTickets.reduce((sum, t) => sum + t.total_paid, 0).toFixed(2)}\n`;
      excelContent += `Compradores Únicos,${new Set(filteredTickets.map(t => t.user_id)).size}\n`;
      excelContent += `Tickets Pagos,${filteredTickets.filter(t => t.payment_status === 'paid').length}\n`;
      excelContent += `Tickets Pendentes,${filteredTickets.filter(t => t.payment_status === 'pending').length}\n`;
      excelContent += '\n\n';
      
      // Detalhamento das vendas
      excelContent += 'DETALHAMENTO DAS VENDAS\n';
      excelContent += 'ID Ticket,Rifa,Comprador,Quantidade,Valor Total,Status Pagamento,Data Compra,Valor Unitário\n';
      filteredTickets.forEach(ticket => {
        const raffle = filteredRaffles.find(r => r.id === ticket.raffle_id);
        const unitPrice = ticket.total_paid / ticket.quantity;
        excelContent += `${ticket.id},"${raffle?.title || 'N/A'}","${ticket.app_users?.email || 'N/A'}",${ticket.quantity},R$ ${ticket.total_paid.toFixed(2)},${ticket.payment_status},${new Date(ticket.created_at).toLocaleDateString('pt-BR')},R$ ${unitPrice.toFixed(2)}\n`;
      });
      excelContent += '\n\n';
      
      // Performance das rifas
      excelContent += 'PERFORMANCE DAS RIFAS\n';
      excelContent += 'ID Rifa,Título,Status,Preço Ticket,Data Criação,Tickets Vendidos,Receita Gerada,Taxa Conversão\n';
      filteredRaffles.forEach(raffle => {
        const raffleTickets = filteredTickets.filter(t => t.raffle_id === raffle.id);
        const ticketCount = raffleTickets.reduce((sum, t) => sum + t.quantity, 0);
        const revenue = raffleTickets.reduce((sum, t) => sum + t.total_paid, 0);
        const paidTickets = raffleTickets.filter(t => t.payment_status === 'paid').length;
        const conversionRate = raffleTickets.length > 0 ? (paidTickets / raffleTickets.length * 100).toFixed(1) : '0';
        excelContent += `${raffle.id},"${raffle.title}",${raffle.is_active ? 'Ativa' : 'Inativa'},R$ ${raffle.ticket_price.toFixed(2)},${new Date(raffle.created_at).toLocaleDateString('pt-BR')},${ticketCount},R$ ${revenue.toFixed(2)},${conversionRate}%\n`;
      });
      excelContent += '\n\n';
      
      // Análise de compradores
      const buyersAnalysis = filteredTickets.reduce((acc: Record<string, any>, ticket) => {
        const userId = ticket.user_id;
        const email = ticket.app_users?.email || 'Email não disponível';
        
        if (!acc[userId]) {
          acc[userId] = {
            email,
            totalSpent: 0,
            totalTickets: 0,
            purchaseCount: 0,
            firstPurchase: ticket.created_at,
            lastPurchase: ticket.created_at
          };
        }
        
        acc[userId].totalSpent += ticket.total_paid;
        acc[userId].totalTickets += ticket.quantity;
        acc[userId].purchaseCount += 1;
        
        if (new Date(ticket.created_at) < new Date(acc[userId].firstPurchase)) {
          acc[userId].firstPurchase = ticket.created_at;
        }
        if (new Date(ticket.created_at) > new Date(acc[userId].lastPurchase)) {
          acc[userId].lastPurchase = ticket.created_at;
        }
        
        return acc;
      }, {});
      
      excelContent += 'ANÁLISE DE COMPRADORES\n';
      excelContent += 'Email,Total Gasto,Total Tickets,Número Compras,Primeira Compra,Última Compra,Ticket Médio\n';
      Object.values(buyersAnalysis).forEach((buyer: any) => {
        const avgTicket = buyer.totalSpent / buyer.purchaseCount;
        excelContent += `"${buyer.email}",R$ ${buyer.totalSpent.toFixed(2)},${buyer.totalTickets},${buyer.purchaseCount},${new Date(buyer.firstPurchase).toLocaleDateString('pt-BR')},${new Date(buyer.lastPurchase).toLocaleDateString('pt-BR')},R$ ${avgTicket.toFixed(2)}\n`;
      });
      
      // Criar e baixar arquivo
      const blob = new Blob([excelContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: 'Excel Exportado!',
        description: `Arquivo ${filename} foi baixado. Abra no Excel para melhor visualização.`,
        status: 'success',
        duration: 4000,
      });
      
    } catch (error: any) {
      toast({
        title: 'Erro na Exportação Excel',
        description: error.message || 'Não foi possível exportar para Excel',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Funções de utilidade nativas
  const handleCopyBuyersData = async () => {
    try {
      setIsExporting(true);
      
      // Preparar dados dos compradores filtrados
      const buyersData = tickets.reduce((acc: Record<string, BuyerData>, ticket) => {
        const userId = ticket.user_id;
        const email = ticket.app_users?.email || 'Email não disponível';
        
        if (!acc[userId]) {
          acc[userId] = {
            id: userId,
            email,
            name: email.split('@')[0],
            totalSpent: 0,
            totalTickets: 0,
            purchaseCount: 0,
            raffles: new Set<string>(),
            tickets: [],
            firstPurchase: ticket.created_at,
            lastPurchase: ticket.created_at
          };
        }
        
        acc[userId].totalSpent += ticket.total_paid;
        acc[userId].totalTickets += ticket.quantity;
        acc[userId].tickets.push(ticket);
        acc[userId].raffles.add(ticket.raffle_id);
        
        if (new Date(ticket.created_at) < new Date(acc[userId].firstPurchase)) {
          acc[userId].firstPurchase = ticket.created_at;
        }
        if (new Date(ticket.created_at) > new Date(acc[userId].lastPurchase)) {
          acc[userId].lastPurchase = ticket.created_at;
        }
        
        return acc;
      }, {});
      
      const buyersArray = Object.values(buyersData).map(buyer => ({
        ...buyer,
        purchaseCount: buyer.raffles.size
      }));
      
      // Aplicar filtros
      const filteredBuyers = buyersArray.filter(buyer => {
        const matchesSearch = buyer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            buyer.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesMinAmount = !minSpent || buyer.totalSpent >= parseFloat(minSpent);
        const matchesMaxAmount = !maxSpent || buyer.totalSpent <= parseFloat(maxSpent);
        
        return matchesSearch && matchesMinAmount && matchesMaxAmount;
      });
      
      // Criar texto formatado para clipboard
      const header = 'Email\tNome\tTotal Gasto\tTotal Tickets\tCompras\tPrimeira Compra\tÚltima Compra\tStatus';
      const rows = filteredBuyers.map(buyer => {
        const status = buyer.totalSpent >= 500 ? 'VIP' : 
                      buyer.totalSpent >= 200 ? 'Premium' : 
                      buyer.purchaseCount >= 5 ? 'Ativo' : 'Novo';
        
        return [
          buyer.email,
          buyer.name,
          `R$ ${buyer.totalSpent.toFixed(2)}`,
          buyer.totalTickets.toString(),
          buyer.purchaseCount.toString(),
          new Date(buyer.firstPurchase).toLocaleDateString('pt-BR'),
          new Date(buyer.lastPurchase).toLocaleDateString('pt-BR'),
          status
        ].join('\t');
      });
      
      const clipboardText = [header, ...rows].join('\n');
      
      // Copiar para clipboard
      await navigator.clipboard.writeText(clipboardText);
      
      toast({
        title: 'Dados copiados!',
        description: `${filteredBuyers.length} compradores copiados para a área de transferência. Cole em Excel/Sheets.`,
        status: 'success',
        duration: 4000,
      });
    } catch (error: any) {
      toast({
        title: 'Erro ao copiar dados',
        description: error.message || 'Não foi possível copiar os dados',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrintBuyersReport = () => {
    // Preparar dados para impressão
    const buyersData = tickets.reduce((acc: Record<string, BuyerData>, ticket) => {
      const userId = ticket.user_id;
      const email = ticket.app_users?.email || 'Email não disponível';
      
      if (!acc[userId]) {
        acc[userId] = {
          id: userId,
          email,
          name: email.split('@')[0],
          totalSpent: 0,
          totalTickets: 0,
          purchaseCount: 0,
          raffles: new Set<string>(),
          tickets: [],
          firstPurchase: ticket.created_at,
          lastPurchase: ticket.created_at
        };
      }
      
      acc[userId].totalSpent += ticket.total_paid;
      acc[userId].totalTickets += ticket.quantity;
      acc[userId].tickets.push(ticket);
      acc[userId].raffles.add(ticket.raffle_id);
      
      return acc;
    }, {});
    
    const buyersArray = Object.values(buyersData).map(buyer => ({
      ...buyer,
      purchaseCount: buyer.raffles.size
    }));
    
    // Aplicar filtros
    const filteredBuyers = buyersArray.filter(buyer => {
      const matchesSearch = buyer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          buyer.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesMinAmount = !minSpent || buyer.totalSpent >= parseFloat(minSpent);
      const matchesMaxAmount = !maxSpent || buyer.totalSpent <= parseFloat(maxSpent);
      
      return matchesSearch && matchesMinAmount && matchesMaxAmount;
    });
    
    // Criar HTML para impressão
    const printContent = `
      <html>
        <head>
          <title>Relatório de Compradores - RifaKa</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { color: #2D3748; text-align: center; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .summary { background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
            .date { text-align: center; color: #666; margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <h1>Relatório de Compradores - RifaKa</h1>
          <div class="date">Gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}</div>
          
          <div class="summary">
            <h3>Resumo</h3>
            <p><strong>Total de Compradores:</strong> ${filteredBuyers.length}</p>
            <p><strong>Receita Total:</strong> R$ ${filteredBuyers.reduce((sum, b) => sum + b.totalSpent, 0).toFixed(2)}</p>
            <p><strong>Total de Tickets:</strong> ${filteredBuyers.reduce((sum, b) => sum + b.totalTickets, 0)}</p>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>Email</th>
                <th>Nome</th>
                <th>Total Gasto</th>
                <th>Tickets</th>
                <th>Compras</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filteredBuyers.map(buyer => {
                const status = buyer.totalSpent >= 500 ? 'VIP' : 
                              buyer.totalSpent >= 200 ? 'Premium' : 
                              buyer.purchaseCount >= 5 ? 'Ativo' : 'Novo';
                return `
                  <tr>
                    <td>${buyer.email}</td>
                    <td>${buyer.name}</td>
                    <td>R$ ${buyer.totalSpent.toFixed(2)}</td>
                    <td>${buyer.totalTickets}</td>
                    <td>${buyer.purchaseCount}</td>
                    <td>${status}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    
    // Abrir janela de impressão
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleCreateRaffle = async () => {
    // try {
    //   // Definir admin_id do usuário logado
    //   const dataToInsert = {
    //     ...formData,
    //     admin_id: user?.id || ''
    //   };
      
    //   const { error } = await supabase
    //     .from('raffles')
    //     .insert([dataToInsert]);

    //   if (error) throw error;

    //   toast({
    //     title: 'Rifa criada com sucesso!',
    //     status: 'success',
    //     duration: 3000,
    //   });

    //   onClose();
    //   resetForm();
    //   fetchRaffles();
    // } catch (error: any) {
    //   toast({
    //     title: 'Erro ao criar rifa',
    //     description: error.message,
    //     status: 'error',
    //     duration: 3000,
    //   });
    // }

  const user = supabase.auth.getUser(); 

  const { title, description, image_url, ticket_price, start_date, end_date } = formData;

  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData?.user?.id) {
    console.error("Erro ao obter usuário logado:", userError);
    return;
  }

  const { data, error } = await supabase.from('raffles').insert([
    {
      admin_id: userData.user.id, // <-- esse campo era obrigatório
      title,
      description,
      image_url,
      ticket_price,
      start_date,
      end_date,
      is_active: true
    }
  ]);

  if (error) {
    console.error("Erro ao criar rifa:", error.message);
  } else {
    console.log("Rifa criada com sucesso:", data);
    fetchRaffles(); // recarrega as rifas
    onClose();      // fecha o modal
  }
  };

  const handleUpdateRaffle = async () => {
    if (!editingRaffle) return;

    try {
      const { error } = await supabase
        .from('raffles')
        .update(formData)
        .eq('id', editingRaffle.id);

      if (error) throw error;

      toast({
        title: 'Rifa atualizada com sucesso!',
        status: 'success',
        duration: 3000,
      });

      onClose();
      resetForm();
      fetchRaffles();
    } catch (error: any) {
      toast({
        title: 'Erro ao atualizar rifa',
        description: error.message,
        status: 'error',
        duration: 3000,
      });
    }
  };

  const handleDeleteRaffle = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta rifa?')) return;

    try {
      const { error } = await supabase
        .from('raffles')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Rifa excluída com sucesso!',
        status: 'success',
        duration: 3000,
      });

      fetchRaffles();
    } catch (error: any) {
      toast({
        title: 'Erro ao excluir rifa',
        description: error.message,
        status: 'error',
        duration: 3000,
      });
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      image_url: '',
      ticket_price: 0,
      start_date: '',
      end_date: '',
      is_active: true,
      admin_id: user?.id || '',
    });
    setEditingRaffle(null);
  };

  const openCreateModal = () => {
    setEditingRaffle(null);
    resetForm();
    onOpen();
  };

  const openEditModal = (raffle: Raffle) => {
    setEditingRaffle(raffle);
    setFormData({
      title: raffle.title,
      description: raffle.description || '',
      image_url: raffle.image_url || '',
      ticket_price: raffle.ticket_price,
      start_date: raffle.start_date,
      end_date: raffle.end_date,
      is_active: raffle.is_active,
      admin_id: raffle.admin_id,
    });
    onOpen();
  };

  const renderBuyers = () => {

    // Verificar se tickets está disponível e é um array
    if (!Array.isArray(tickets)) {
      return (
        <VStack spacing={8} align="stretch">
          <Box>
            <Heading size="lg" mb={2}>Compradores</Heading>
            <Text color="red.500">Erro ao carregar dados dos compradores. Tente recarregar a página.</Text>
          </Box>
          <Button onClick={() => window.location.reload()} colorScheme="blue">
            Recarregar Página
          </Button>
        </VStack>
      );
    }

    // Agrupar tickets por comprador
    const buyersData = tickets.reduce((acc: Record<string, BuyerData>, ticket) => {
      const userId = ticket.user_id;
      const email = ticket.app_users?.email || 'Email não disponível';
      
      if (!acc[userId]) {
        acc[userId] = {
          id: userId,
          email,
          name: email.split('@')[0],
          totalSpent: 0,
          totalTickets: 0,
          purchaseCount: 0,
          raffles: new Set<string>(),
          tickets: [],
          firstPurchase: ticket.created_at,
          lastPurchase: ticket.created_at
        };
      }
      
      acc[userId].totalSpent += ticket.total_paid;
      acc[userId].totalTickets += ticket.quantity;
      acc[userId].purchaseCount += 1;
      acc[userId].raffles.add(ticket.raffle_id);
      acc[userId].tickets.push(ticket);
      
      if (new Date(ticket.created_at) < new Date(acc[userId].firstPurchase)) {
        acc[userId].firstPurchase = ticket.created_at;
      }
      if (new Date(ticket.created_at) > new Date(acc[userId].lastPurchase)) {
        acc[userId].lastPurchase = ticket.created_at;
      }
      
      return acc;
    }, {});

    // Filtrar e ordenar compradores
    const filteredBuyers = Object.values(buyersData).filter((buyer: BuyerData) => {
      const matchesSearch = !buyersFilter.search || 
        buyer.email.toLowerCase().includes(buyersFilter.search.toLowerCase());
      const matchesMinAmount = !buyersFilter.minAmount || buyer.totalSpent >= parseFloat(buyersFilter.minAmount);
      const matchesMaxAmount = !buyersFilter.maxAmount || buyer.totalSpent <= parseFloat(buyersFilter.maxAmount);
      
      return matchesSearch && matchesMinAmount && matchesMaxAmount;
    }).sort((a: BuyerData, b: BuyerData) => {
      switch (buyersFilter.sortBy) {
        case 'totalSpent': return b.totalSpent - a.totalSpent;
        case 'totalTickets': return b.totalTickets - a.totalTickets;
        case 'recent': return new Date(b.lastPurchase).getTime() - new Date(a.lastPurchase).getTime();
        default: return b.totalSpent - a.totalSpent;
      }
    });

    // Paginação
    const totalPages = Math.ceil(filteredBuyers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedBuyers = filteredBuyers.slice(startIndex, startIndex + itemsPerPage);

    const buyersStats = {
      totalBuyers: new Set(tickets.map(t => t.user_id)).size,
      totalTickets: tickets.reduce((sum, t) => sum + t.quantity, 0),
      totalRevenue: tickets.reduce((sum, t) => sum + t.total_paid, 0),
      avgTicketsPerBuyer: tickets.length > 0 ? (tickets.reduce((sum, t) => sum + t.quantity, 0) / new Set(tickets.map(t => t.user_id)).size) : 0
    };



    return (
      <VStack spacing={8} align="stretch">
        <HStack justify="space-between" align="start" wrap="wrap">
          <Box>
            <Heading size="lg" mb={2}>Compradores</Heading>
            <HStack spacing={4} wrap="wrap">
              <Badge colorScheme="blue" fontSize="md" px={3} py={1}>
                {filteredBuyers.length} compradores
              </Badge>
              <Badge colorScheme="green" fontSize="md" px={3} py={1}>
                R$ {filteredBuyers.reduce((sum: number, b: BuyerData) => sum + b.totalSpent, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </Badge>
              <Badge colorScheme="purple" fontSize="md" px={3} py={1}>
                {filteredBuyers.reduce((sum: number, b: BuyerData) => sum + b.totalTickets, 0)} tickets
              </Badge>
            </HStack>
          </Box>
          
          {/* Botões de Utilidades */}
          <HStack spacing={2}>
            <Button
              leftIcon={<FiCopy />}
              size="sm"
              variant="outline"
              colorScheme="blue"
              onClick={handleCopyBuyersData}
              isLoading={isExporting}
              loadingText="Copiando..."
              title="Copiar dados para Excel/Sheets"
            >
              Copiar
            </Button>
            <Button
              leftIcon={<FiEye />}
              size="sm"
              variant="outline"
              colorScheme="green"
              onClick={handlePrintBuyersReport}
              title="Imprimir relatório"
            >
              Imprimir
            </Button>
          </HStack>
        </HStack>

        {/* Estatísticas dos Compradores */}
        <Grid templateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={4}>
          <Card>
            <CardBody>
              <Stat>
                <StatLabel>Total de Compradores</StatLabel>
                <StatNumber>{buyersStats.totalBuyers}</StatNumber>
                <StatHelpText>Usuários únicos</StatHelpText>
              </Stat>
            </CardBody>
          </Card>
          
          <Card>
            <CardBody>
              <Stat>
                <StatLabel>Total de Tickets</StatLabel>
                <StatNumber>{buyersStats.totalTickets}</StatNumber>
                <StatHelpText>Tickets vendidos</StatHelpText>
              </Stat>
            </CardBody>
          </Card>
          
          <Card>
            <CardBody>
              <Stat>
                <StatLabel>Receita Total</StatLabel>
                <StatNumber>R$ {buyersStats.totalRevenue.toFixed(2)}</StatNumber>
                <StatHelpText>Valor arrecadado</StatHelpText>
              </Stat>
            </CardBody>
          </Card>
          
          <Card>
            <CardBody>
              <Stat>
                <StatLabel>Média por Comprador</StatLabel>
                <StatNumber>{buyersStats.avgTicketsPerBuyer.toFixed(1)}</StatNumber>
                <StatHelpText>Tickets por usuário</StatHelpText>
              </Stat>
            </CardBody>
          </Card>
        </Grid>

        {/* Filtros Avançados */}
        <Card>
          <CardBody>
            <VStack spacing={4}>
              <Heading size="md">Filtros e Busca</Heading>
              
              <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={4} w="full">
                <Box>
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Buscar por email:</Text>
                  <Input
                    placeholder="Digite o email do comprador"
                    value={buyersFilter.search}
                    onChange={(e) => setBuyersFilter({...buyersFilter, search: e.target.value})}
                  />
                </Box>
                
                <Box>
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Valor mínimo:</Text>
                  <Input
                    type="number"
                    placeholder="R$ 0,00"
                    value={buyersFilter.minAmount}
                    onChange={(e) => setBuyersFilter({...buyersFilter, minAmount: e.target.value})}
                  />
                </Box>
                
                <Box>
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Valor máximo:</Text>
                  <Input
                    type="number"
                    placeholder="R$ 999,99"
                    value={buyersFilter.maxAmount}
                    onChange={(e) => setBuyersFilter({...buyersFilter, maxAmount: e.target.value})}
                  />
                </Box>
              </Grid>
              
              <HStack w="full" spacing={4} flexWrap="wrap">
                <Box>
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Ordenar por:</Text>
                  <select
                    style={{
                      width: '200px',
                      padding: '8px',
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      backgroundColor: 'white'
                    }}
                    value={buyersFilter.sortBy}
                    onChange={(e) => setBuyersFilter({...buyersFilter, sortBy: e.target.value})}
                  >
                    <option value="totalSpent">Maior valor gasto</option>
                    <option value="totalTickets">Mais tickets</option>
                    <option value="recent">Mais recente</option>
                  </select>
                </Box>
                
                <Box minW="150px">
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Rifa:</Text>
                  <select
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      backgroundColor: 'white'
                    }}
                    value={buyersFilter.raffle}
                    onChange={(e) => setBuyersFilter({...buyersFilter, raffle: e.target.value})}
                  >
                    <option value="">Todas as rifas</option>
                    {raffles.map(raffle => (
                      <option key={raffle.id} value={raffle.id}>{raffle.title}</option>
                    ))}
                  </select>
                </Box>
                
                <Box minW="150px">
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Status:</Text>
                  <select
                    style={{
                      width: '100%',
                      padding: '8px',
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      backgroundColor: 'white'
                    }}
                    value={buyersFilter.status}
                    onChange={(e) => setBuyersFilter({...buyersFilter, status: e.target.value})}
                  >
                    <option value="">Todos os status</option>
                    <option value="pending">Pendente</option>
                    <option value="paid">Pago</option>
                    <option value="failed">Falhou</option>
                  </select>
                </Box>
              </HStack>
              
              <HStack w="full" spacing={4}>
                <Box>
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Data inicial:</Text>
                  <Input
                    type="date"
                    value={buyersFilter.dateFrom}
                    onChange={(e) => setBuyersFilter({...buyersFilter, dateFrom: e.target.value})}
                  />
                </Box>
                
                <Box>
                  <Text fontSize="sm" fontWeight="medium" mb={2}>Data final:</Text>
                  <Input
                    type="date"
                    value={buyersFilter.dateTo}
                    onChange={(e) => setBuyersFilter({...buyersFilter, dateTo: e.target.value})}
                  />
                </Box>
                
                <Box alignSelf="flex-end">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => setBuyersFilter({
                      raffle: '',
                      status: '',
                      dateFrom: '',
                      dateTo: '',
                      search: '',
                      minAmount: '',
                      maxAmount: '',
                      sortBy: 'totalSpent'
                    })}
                  >
                    Limpar Filtros
                  </Button>
                </Box>
              </HStack>
            </VStack>
          </CardBody>
        </Card>

        {/* Cards de Compradores */}
        <Card>
          <CardBody>
            {loading ? (
              <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }} gap={6}>
                {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} height="200px" borderRadius="md" />)}
              </Grid>
            ) : filteredBuyers.length === 0 ? (
              <Box textAlign="center" py={10}>
                <Text fontSize="lg" color="gray.500" mb={4}>
                  {Object.keys(buyersData).length === 0 ? 'Nenhum comprador encontrado' : 'Nenhum comprador corresponde aos filtros'}
                </Text>
                <Text fontSize="sm" color="gray.400">
                  Os compradores aparecerão aqui quando houver vendas de tickets
                </Text>
              </Box>
            ) : (
              <VStack spacing={6} align="stretch">
                <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }} gap={6}>
                  {paginatedBuyers.map((buyer) => {
                    const getBuyerBadge = (buyer) => {
                      if (buyer.totalSpent >= 500) return { color: 'gold', label: 'VIP' };
                      if (buyer.totalSpent >= 200) return { color: 'purple', label: 'Premium' };
                      if (buyer.purchaseCount >= 5) return { color: 'blue', label: 'Ativo' };
                      return { color: 'gray', label: 'Novo' };
                    };
                    
                    const badge = getBuyerBadge(buyer);
                    
                    return (
                      <Card 
                        key={buyer.id} 
                        variant="outline" 
                        cursor="pointer"
                        _hover={{ shadow: 'md', transform: 'translateY(-2px)' }}
                        transition="all 0.2s"
                        onClick={() => {
                          setSelectedBuyer(buyer);
                          onDetailOpen();
                        }}
                      >
                        <CardBody>
                          <VStack spacing={4} align="stretch">
                            <HStack justify="space-between">
                              <VStack align="start" spacing={1}>
                                <Text fontWeight="bold" fontSize="lg" noOfLines={1}>
                                  {buyer.name}
                                </Text>
                                <Text fontSize="sm" color="gray.600" noOfLines={1}>
                                  {buyer.email}
                                </Text>
                              </VStack>
                              <Badge colorScheme={badge.color} variant="subtle">
                                {badge.label}
                              </Badge>
                            </HStack>
                            
                            <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                              <Box textAlign="center" p={3} bg="green.50" borderRadius="md">
                                <Text fontSize="xl" fontWeight="bold" color="green.600">
                                  R$ {buyer.totalSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </Text>
                                <Text fontSize="xs" color="gray.600">Total Gasto</Text>
                              </Box>
                              
                              <Box textAlign="center" p={3} bg="blue.50" borderRadius="md">
                                <Text fontSize="xl" fontWeight="bold" color="blue.600">
                                  {buyer.totalTickets}
                                </Text>
                                <Text fontSize="xs" color="gray.600">Tickets</Text>
                              </Box>
                            </Grid>
                            
                            <HStack justify="space-between" fontSize="sm" color="gray.600">
                              <Text>{buyer.purchaseCount} compras</Text>
                              <Text>{buyer.raffles.size} rifas</Text>
                            </HStack>
                            
                            <Text fontSize="xs" color="gray.500" textAlign="center">
                              Última compra: {new Date(buyer.lastPurchase).toLocaleDateString('pt-BR')}
                            </Text>
                          </VStack>
                        </CardBody>
                      </Card>
                    );
                  })}
                </Grid>
                
                {/* Paginação */}
                {totalPages > 1 && (
                  <HStack justify="center" spacing={4}>
                    <Button 
                      size="sm" 
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      isDisabled={currentPage === 1}
                    >
                      Anterior
                    </Button>
                    
                    <HStack spacing={2}>
                      {[...Array(totalPages)].map((_, i) => (
                        <Button
                          key={i + 1}
                          size="sm"
                          variant={currentPage === i + 1 ? 'solid' : 'outline'}
                          colorScheme={currentPage === i + 1 ? 'blue' : 'gray'}
                          onClick={() => setCurrentPage(i + 1)}
                        >
                          {i + 1}
                        </Button>
                      ))}
                    </HStack>
                    
                    <Button 
                      size="sm" 
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      isDisabled={currentPage === totalPages}
                    >
                      Próxima
                    </Button>
                  </HStack>
                )}
              </VStack>
            )}
          </CardBody>
        </Card>
        
        {/* Modal de Detalhes do Comprador */}
        <Modal isOpen={isDetailOpen} onClose={onDetailClose} size="xl">
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>
              Detalhes do Comprador
            </ModalHeader>
            <ModalCloseButton />
            <ModalBody pb={6}>
              {selectedBuyer && (
                <VStack spacing={6} align="stretch">
                  <HStack spacing={4}>
                    <Box flex={1}>
                      <Text fontSize="lg" fontWeight="bold">{selectedBuyer.name}</Text>
                      <Text color="gray.600">{selectedBuyer.email}</Text>
                    </Box>
                    <VStack align="end">
                      <Text fontSize="xl" fontWeight="bold" color="green.500">
                        R$ {selectedBuyer.totalSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </Text>
                      <Text fontSize="sm" color="gray.600">Total gasto</Text>
                    </VStack>
                  </HStack>
                  
                  <Grid templateColumns="repeat(3, 1fr)" gap={4}>
                    <Box textAlign="center" p={4} bg="blue.50" borderRadius="md">
                      <Text fontSize="2xl" fontWeight="bold" color="blue.600">
                        {selectedBuyer.totalTickets}
                      </Text>
                      <Text fontSize="sm" color="gray.600">Total de Tickets</Text>
                    </Box>
                    <Box textAlign="center" p={4} bg="purple.50" borderRadius="md">
                      <Text fontSize="2xl" fontWeight="bold" color="purple.600">
                        {selectedBuyer.purchaseCount}
                      </Text>
                      <Text fontSize="sm" color="gray.600">Compras Realizadas</Text>
                    </Box>
                    <Box textAlign="center" p={4} bg="orange.50" borderRadius="md">
                      <Text fontSize="2xl" fontWeight="bold" color="orange.600">
                        {selectedBuyer.raffles.size}
                      </Text>
                      <Text fontSize="sm" color="gray.600">Rifas Participadas</Text>
                    </Box>
                  </Grid>
                  
                  <Box>
                    <Text fontWeight="bold" mb={3}>Histórico de Compras</Text>
                    <VStack spacing={2} align="stretch" maxH="300px" overflowY="auto">
                      {selectedBuyer.tickets.map((ticket) => {
                        const raffle = raffles.find(r => r.id === ticket.raffle_id);
                        return (
                          <Card key={ticket.id} variant="outline" size="sm">
                            <CardBody>
                              <HStack justify="space-between">
                                <VStack align="start" spacing={1}>
                                  <Text fontSize="sm" fontWeight="semibold">
                                    {raffle?.title || 'Rifa não encontrada'}
                                  </Text>
                                  <Text fontSize="xs" color="gray.600">
                                    {ticket.quantity} tickets • {new Date(ticket.created_at).toLocaleDateString('pt-BR')}
                                  </Text>
                                </VStack>
                                <VStack align="end" spacing={1}>
                                  <Text fontSize="sm" fontWeight="bold" color="green.500">
                                    R$ {ticket.total_paid.toFixed(2)}
                                  </Text>
                                  <Badge 
                                    size="sm"
                                    colorScheme={
                                      ticket.payment_status === 'paid' ? 'green' :
                                      ticket.payment_status === 'pending' ? 'yellow' : 'red'
                                    }
                                  >
                                    {ticket.payment_status === 'paid' ? 'Pago' :
                                     ticket.payment_status === 'pending' ? 'Pendente' : 'Falhou'}
                                  </Badge>
                                </VStack>
                              </HStack>
                            </CardBody>
                          </Card>
                        );
                      })}
                    </VStack>
                  </Box>
                </VStack>
              )}
            </ModalBody>
          </ModalContent>
        </Modal>
      </VStack>
    );
  };

  const renderDashboard = () => {
    const getStatusColor = (isActive: boolean) => isActive ? 'green' : 'gray';
    const getPaymentStatusColor = (status: string) => {
      switch (status) {
        case 'paid': return 'green';
        case 'pending': return 'yellow';
        case 'failed': return 'red';
        default: return 'gray';
      }
    };

    const recentRaffles = raffles.slice(0, 5);
    const recentTickets = tickets.slice(0, 5);
    const pendingTickets = tickets.filter(t => t.payment_status === 'pending').length;
    const paidTickets = tickets.filter(t => t.payment_status === 'paid').length;
    
    
    
    
    return (
      
      <VStack spacing={8} align="stretch">

        {/* Dashboard Administrativo - Cards de Estatísticas 
         ----------------------------------------------------------------*/}

        <Box>
          <Heading size="lg" mb={2}>Dashboard Administrativo</Heading>
          <Text color="gray.600">Visão geral do sistema de rifas</Text>
        </Box>
        
        <Grid templateColumns="repeat(auto-fit, minmax(280px, 1fr))" gap={6}>
          <Card bg="blue.50" borderColor="blue.100" borderLeft="4px solid" borderLeftColor="blue.500">
            <CardBody>
              <HStack justify="space-between">
                <Box>
                  <Stat>
                    <StatLabel color="blue.600">Total de Rifas</StatLabel>
                    <StatNumber color="blue.700" fontSize="2xl">{stats.totalRaffles}</StatNumber>
                    <StatHelpText color="blue.500">Todas as rifas criadas</StatHelpText>
                  </Stat>
                </Box>
                <Box p={3} bg="blue.100" borderRadius="full">
                  <FiEye size={24} color="#3182CE" />
                </Box>
              </HStack>
            </CardBody>
          </Card>
          
          <Card bg="green.50" borderColor="green.100" borderLeft="4px solid" borderLeftColor="green.500">
            <CardBody>
              <HStack justify="space-between">
                <Box>
                  <Stat>
                    <StatLabel color="green.600">Rifas Ativas</StatLabel>
                    <StatNumber color="green.700" fontSize="2xl">{stats.activeRaffles}</StatNumber>
                    <StatHelpText color="green.500">Em andamento</StatHelpText>
                  </Stat>
                </Box>
                <Box p={3} bg="green.100" borderRadius="full">
                  <FiPlus size={24} color="#38A169" />
                </Box>
              </HStack>
            </CardBody>
          </Card>
          
          <Card bg="purple.50" borderColor="purple.100" borderLeft="4px solid" borderLeftColor="purple.500">
            <CardBody>
              <HStack justify="space-between">
                <Box>
                  <Stat>
                    <StatLabel color="purple.600">Total de Tickets</StatLabel>
                    <StatNumber color="purple.700" fontSize="2xl">{stats.totalTickets}</StatNumber>
                    <StatHelpText color="purple.500">
                      {paidTickets} pagos • {pendingTickets} pendentes
                    </StatHelpText>
                  </Stat>
                </Box>
                <Box p={3} bg="purple.100" borderRadius="full">
                  <FiEdit size={24} color="#805AD5" />
                </Box>
              </HStack>
            </CardBody>
          </Card>
          
          <Card bg="orange.50" borderColor="orange.100" borderLeft="4px solid" borderLeftColor="orange.500">
            <CardBody>
              <HStack justify="space-between">
                <Box>
                  <Stat>
                    <StatLabel color="orange.600">Receita Total</StatLabel>
                    <StatNumber color="orange.700" fontSize="2xl">
                      R$ {stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </StatNumber>
                    <StatHelpText color="orange.500">Valor arrecadado</StatHelpText>
                  </Stat>
                </Box>
                <Box p={3} bg="orange.100" borderRadius="full">
                  <FiDollarSign size={24} color="#d57d5a"/>
                </Box>
              </HStack>
            </CardBody>
          </Card>
        </Grid>

        {/* Rifas Recentes - Tickets Recentes
        ------------------------------------------------------- */}

        <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={6}>
          
          {/* Rifas Recentes
        ------------------------------------------------------- */}

          <Card borderColor="gray.200">
            <CardBody >
              <VStack align="stretch" spacing={4}>
                <HStack justify="space-between">
                  <Heading size="md">Rifas Recentes</Heading>
                  <Button size="sm" variant="ghost" onClick={() => setActiveSection('rifas')}>
                    Ver todas
                  </Button>
                </HStack>
                
                {loading ? (
                  <VStack spacing={3}>
                    {[1, 2, 3].map(i => <Skeleton key={i} height="60px" />)}
                  </VStack>
                ) : recentRaffles.length > 0 ? (
                  <VStack spacing={3} align="stretch">
                    {recentRaffles.map((raffle) => (
                      <Box key={raffle.id} p={3} bg="gray.50" borderRadius="md">
                        <HStack justify="space-between">
                          <VStack align="start" spacing={1}>
                            <Text fontWeight="semibold" fontSize="sm">{raffle.title}</Text>
                            <Text fontSize="xs" color="gray.600">
                              R$ {raffle.ticket_price.toFixed(2)} • {new Date(raffle.created_at).toLocaleDateString('pt-BR')}
                            </Text>
                          </VStack>
                          <Badge colorScheme={getStatusColor(raffle.is_active)} size="sm">
                            {raffle.is_active ? 'Ativa' : 'Inativa'}
                          </Badge>
                        </HStack>
                      </Box>
                    ))}
                  </VStack>
                ) : (
                  <Text color="gray.500" textAlign="center" py={4}>
                    Nenhuma rifa criada ainda
                  </Text>
                )}
              </VStack>
            </CardBody>
          </Card>

          {/* Tickets Recentes 
          -----------------------------------------------------*/}
          <Card borderColor="gray.200">
            <CardBody>
              <VStack align="stretch" spacing={4}>
                <HStack justify="space-between">
                  <Heading size="md">Tickets Recentes</Heading>
                  <Button size="sm" variant="ghost" onClick={() => setActiveSection('compradores')}>
                    Ver todos
                  </Button>
                </HStack>
                
                {loading ? (
                  <VStack spacing={3}>
                    {[1, 2, 3].map(i => <Skeleton key={i} height="60px" />)}
                  </VStack>
                ) : recentTickets.length > 0 ? (
                  <VStack spacing={3} align="stretch">
                    {recentTickets.map((ticket) => (
                      <Box key={ticket.id} p={3} bg="gray.50" borderRadius="md">
                        <HStack justify="space-between">
                          <VStack align="start" spacing={1}>
                            <Text fontWeight="semibold" fontSize="sm">
                              {ticket.quantity} ticket{ticket.quantity > 1 ? 's' : ''}
                            </Text>
                            <Text fontSize="xs" color="gray.600">
                              R$ {ticket.total_paid.toFixed(2)} • {new Date(ticket.created_at).toLocaleDateString('pt-BR')}
                            </Text>
                          </VStack>
                          <Badge colorScheme={getPaymentStatusColor(ticket.payment_status)} size="sm">
                            {ticket.payment_status === 'paid' ? 'Pago' : 
                             ticket.payment_status === 'pending' ? 'Pendente' : 'Falhou'}
                          </Badge>
                        </HStack>
                      </Box>
                    ))}
                  </VStack>
                ) : (
                  <Text color="gray.500" textAlign="center" py={4}>
                    Nenhum ticket vendido ainda
                  </Text>
                )}
              </VStack>
            </CardBody>
          </Card>
        </Grid>

        {/* Ações Rápidas 
        --------------------------------------------------------*/}
        <Card borderColor="gray.200">
          <CardBody>
            <VStack spacing={4}>
              <Heading size="md">Ações Rápidas</Heading>
              <HStack spacing={4} wrap="wrap" justify="center">
                <Button 
                  leftIcon={<FiPlus />} 
                  bg="blue.500"
                  color="white"
                  _hover={{ bg: 'blue.300', color: 'white' }}
                  transition="all .3s ease"
                  onClick={() => setActiveSection('nova-rifa')}
                >
                  Nova Rifa
                </Button>
                <Button 
                  leftIcon={<FiEye />} 
                  variant="outline" 
                  onClick={() => setActiveSection('rifas')}
                >
                  Gerenciar Rifas
                </Button>
                <Button 
                  leftIcon={<FiEdit />} 
                  variant="outline" 
                  onClick={() => setActiveSection('compradores')}
                >
                  Ver Compradores
                </Button>
              </HStack>
            </VStack>
          </CardBody>
        </Card>
      </VStack>
    );
  };

  {/* Minhas Rifas 
  --------------------------------------------------------*/}

  const renderRaffles = () => (
    <VStack spacing={6} align="stretch">

      <HStack justify="space-between">
        <Heading size="lg">Minhas Rifas</Heading>
        <Button
          leftIcon={<FiPlus />} 
          bg="blue.500"
          color="white"
          _hover={{ bg: 'blue.300', color: 'white' }}
          transition="all .3s ease"
          onClick={openCreateModal}
        >
          Nova Rifa
        </Button>
      </HStack>

      <Card borderColor="gray.200">
        <CardBody>
          {loading ? (
            <VStack spacing={4}>
              <Skeleton height="20px" />
              <Skeleton height="20px" />
              <Skeleton height="20px" />
            </VStack>
          ) : raffles.length === 0 ? (
            <Box textAlign="center" py={10}>
              <Text fontSize="lg" color="gray.500" mb={4}>
                Nenhuma rifa encontrada
              </Text>
              <Button colorScheme="brand" onClick={openCreateModal}>
                Criar primeira rifa
              </Button>
            </Box>
          ) : (
            <Grid templateColumns="repeat(auto-fill, minmax(300px, 1fr))" gap={6}>
              {raffles.map((raffle) => (
                <Card key={raffle.id} variant="outline">
                  <CardBody>
                    <VStack align="start" spacing={3}>
                      <HStack justify="space-between" w="full">
                        <Heading size="sm" noOfLines={1}>
                          {raffle.title}
                        </Heading>
                        <Badge
                          colorScheme={raffle.is_active ? 'green' : 'red'}
                          variant="subtle"
                        >
                          {raffle.is_active ? 'Ativa' : 'Inativa'}
                        </Badge>
                      </HStack>
                      
                      <Text fontSize="sm" color="gray.600" noOfLines={2}>
                        {raffle.description}
                      </Text>
                      
                      <HStack justify="space-between" w="full">
                        <Text fontWeight="bold" color="brand.500">
                          R$ {raffle.ticket_price.toFixed(2)}
                        </Text>
                        <Text fontSize="sm" color="gray.500">
                          {new Date(raffle.start_date).toLocaleDateString('pt-BR')}
                        </Text>
                      </HStack>
                      
                      <HStack spacing={2} w="full" justify="flex-end">
                        <IconButton
                          aria-label="Visualizar"
                          icon={<FiEye />}
                          size="sm"
                          variant="ghost"
                        />
                        <IconButton
                          aria-label="Editar"
                          icon={<FiEdit />}
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditModal(raffle)}
                        />
                        <IconButton
                          aria-label="Excluir"
                          icon={<FiTrash2 />}
                          size="sm"
                          variant="ghost"
                          colorScheme="red"
                          onClick={() => handleDeleteRaffle(raffle.id)}
                        />
                      </HStack>
                    </VStack>
                  </CardBody>
                </Card>
              ))}
            </Grid>
          )}
        </CardBody>
      </Card>
    </VStack>
  );

 {/* Nova Rifa 
  --------------------------------------------------------*/}

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboard();
      case 'raffles':
        return renderRaffles();
      case 'new-raffle':
        return (
          <VStack spacing={6} align="stretch">
            <Box>
              <Heading size="lg" mb={2}>Nova Rifa</Heading>
              <Text color="gray.600">Crie uma nova rifa preenchendo as informações abaixo</Text>
            </Box>
            
            <Card borderColor="gray.200" borderRadius="md">
              <CardBody>
                <form onSubmit={handleCreateRaffle}>
                  <VStack spacing={6}>
                    <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={6} w="full">
                      <FormControl isRequired>
                        <FormLabel>Título da Rifa</FormLabel>
                        <Input
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          placeholder="Ex: Rifa do iPhone 15 Pro"
                          size="md"
                          borderRadius="md"
                        />
                      </FormControl>

                      <FormControl isRequired>
                        <FormLabel>Preço do Bilhete</FormLabel>
                        <Input
                          type="number"
                          value={formData.ticket_price}
                          onChange={(e) => setFormData({ ...formData, ticket_price: parseFloat(e.target.value) || 0 })}
                          placeholder="0.00"
                          step="0.01"
                          min="0"
                          size="md"
                          borderRadius="md"
                        />
                      </FormControl>
                    </Grid>

                    <FormControl>
                      <FormLabel>Descrição</FormLabel>
                      <Input
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Descreva os detalhes da rifa..."
                        size="md"
                        borderRadius="md"
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel>URL da Imagem</FormLabel>
                      <Input
                        value={formData.image_url}
                        onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                        placeholder="https://exemplo.com/imagem.jpg"
                        size="md"
                      />
                    </FormControl>

                    <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap={6} w="full">
                      <FormControl isRequired>
                        <FormLabel>Data de Início</FormLabel>
                        <Input
                          type="datetime-local"
                          value={formData.start_date}
                          onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                          size="md"
                        />
                      </FormControl>

                      <FormControl isRequired>
                        <FormLabel>Data de Fim</FormLabel>
                        <Input
                          type="datetime-local"
                          value={formData.end_date}
                          onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                          size="md"
                        />
                      </FormControl>
                    </Grid>

                    <HStack spacing={4} w="full" justify="flex-end" pt={4}>
                      <Button 
                        variant="ghost" 
                        onClick={() => {
                          resetForm();
                          setActiveSection('dashboard');
                        }}
                        size="lg"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        colorScheme="blue"
                        leftIcon={<FiPlus />}
                        size="lg"
                        isLoading={loading}
                        loadingText="Criando..."
                      >
                        Criar Rifa
                      </Button>
                    </HStack>
                  </VStack>
                </form>
              </CardBody>
            </Card>
          </VStack>
        );
      case 'buyers':
        return renderBuyers();
      case 'ranking':
        return (
          <VStack spacing={8} align="stretch">
            <Box>
              <Heading size="lg" mb={2}>Ranking de Compradores</Heading>
              <Text color="gray.600">Top compradores por valor gasto e quantidade de tickets</Text>
            </Box>
            
            {/* Métricas do Ranking */}
            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr 1fr' }} gap={6}>
              <Card bg="gold" color="white">
                <CardBody>
                  <VStack spacing={2}>
                    <Text fontSize="3xl">🥇</Text>
                    <Text fontWeight="bold">Top Comprador</Text>
                    <Text fontSize="sm" opacity={0.9}>
                      {tickets.length > 0 ? 
                        `R$ ${Math.max(...tickets.map(t => t.total_paid)).toFixed(2)}` : 
                        'Nenhuma compra ainda'
                      }
                    </Text>
                  </VStack>
                </CardBody>
              </Card>
              
              <Card bg="silver" color="white">
                <CardBody>
                  <VStack spacing={2}>
                    <Text fontSize="3xl">🥈</Text>
                    <Text fontWeight="bold">Mais Tickets</Text>
                    <Text fontSize="sm" opacity={0.9}>
                      {tickets.length > 0 ? 
                        `${Math.max(...tickets.map(t => t.quantity))} tickets` : 
                        'Nenhum ticket ainda'
                      }
                    </Text>
                  </VStack>
                </CardBody>
              </Card>
              
              <Card bg="#CD7F32" color="white">
                <CardBody>
                  <VStack spacing={2}>
                    <Text fontSize="3xl">🥉</Text>
                    <Text fontWeight="bold">Mais Ativo</Text>
                    <Text fontSize="sm" opacity={0.9}>
                      {tickets.length > 0 ? 
                        `${new Set(tickets.map(t => t.user_id)).size} compradores` : 
                        'Nenhum comprador ainda'
                      }
                    </Text>
                  </VStack>
                </CardBody>
              </Card>
            </Grid>

            {/* Ranking por Valor Gasto */}
            <Card>
              <CardBody>
                <VStack spacing={4} align="stretch">
                  <Heading size="md">🏆 Top 10 - Maior Valor Gasto</Heading>
                  
                  {loading ? (
                    <VStack spacing={3}>
                      {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} height="60px" />)}
                    </VStack>
                  ) : tickets.length === 0 ? (
                    <Box textAlign="center" py={8}>
                      <Text fontSize="lg" color="gray.500" mb={2}>
                        Nenhuma compra registrada ainda
                      </Text>
                      <Text fontSize="sm" color="gray.400">
                        O ranking aparecerá quando houver compras de tickets
                      </Text>
                    </Box>
                  ) : (
                    <VStack spacing={3} align="stretch">
                      {(() => {
                        // Agrupar tickets por usuário e calcular total gasto
                        const userTotals = tickets.reduce((acc, ticket) => {
                          const userId = ticket.user_id;
                          const email = ticket.app_users?.email || 'Email não disponível';
                          
                          if (!acc[userId]) {
                            acc[userId] = {
                              email,
                              totalSpent: 0,
                              totalTickets: 0,
                              purchases: 0
                            };
                          }
                          
                          acc[userId].totalSpent += ticket.total_paid;
                          acc[userId].totalTickets += ticket.quantity;
                          acc[userId].purchases += 1;
                          
                          return acc;
                        }, {} as Record<string, any>);
                        
                        // Converter para array e ordenar por valor gasto
                        const sortedUsers = Object.entries(userTotals)
                          .map(([userId, data]) => ({ userId, ...data }))
                          .sort((a, b) => b.totalSpent - a.totalSpent)
                          .slice(0, 10);
                        
                        return sortedUsers.map((user, index) => (
                          <Card key={user.userId} variant="outline" bg={index < 3 ? 'yellow.50' : 'white'}>
                            <CardBody>
                              <HStack justify="space-between">
                                <HStack spacing={4}>
                                  <Box
                                    w={10}
                                    h={10}
                                    bg={index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? '#CD7F32' : 'gray.200'}
                                    color="white"
                                    borderRadius="full"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    fontWeight="bold"
                                  >
                                    {index + 1}
                                  </Box>
                                  
                                  <VStack align="start" spacing={1}>
                                    <Text fontWeight="semibold" fontSize="lg">
                                      {user.email}
                                    </Text>
                                    <HStack spacing={4}>
                                      <Text fontSize="sm" color="gray.600">
                                        {user.totalTickets} tickets
                                      </Text>
                                      <Text fontSize="sm" color="gray.600">
                                        {user.purchases} compras
                                      </Text>
                                    </HStack>
                                  </VStack>
                                </HStack>
                                
                                <VStack align="end" spacing={1}>
                                  <Text fontSize="xl" fontWeight="bold" color="green.500">
                                    R$ {user.totalSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                  </Text>
                                  <Text fontSize="xs" color="gray.500">
                                    Valor total gasto
                                  </Text>
                                </VStack>
                              </HStack>
                            </CardBody>
                          </Card>
                        ));
                      })()
                      }
                    </VStack>
                  )}
                </VStack>
              </CardBody>
            </Card>

            {/* Ranking por Quantidade de Tickets */}
            <Card>
              <CardBody>
                <VStack spacing={4} align="stretch">
                  <Heading size="md">🎫 Top 5 - Mais Tickets Comprados</Heading>
                  
                  {tickets.length === 0 ? (
                    <Box textAlign="center" py={6}>
                      <Text color="gray.500">Nenhum ticket vendido ainda</Text>
                    </Box>
                  ) : (
                    <Grid templateColumns={{ base: '1fr', md: 'repeat(5, 1fr)' }} gap={4}>
                      {(() => {
                        // Agrupar por usuário e ordenar por quantidade de tickets
                        const userTickets = tickets.reduce((acc, ticket) => {
                          const userId = ticket.user_id;
                          const email = ticket.app_users?.email || 'Email não disponível';
                          
                          if (!acc[userId]) {
                            acc[userId] = { email, totalTickets: 0 };
                          }
                          
                          acc[userId].totalTickets += ticket.quantity;
                          return acc;
                        }, {} as Record<string, any>);
                        
                        return Object.entries(userTickets)
                          .map(([userId, data]) => ({ userId, ...data }))
                          .sort((a, b) => b.totalTickets - a.totalTickets)
                          .slice(0, 5)
                          .map((user, index) => (
                            <Card key={user.userId} textAlign="center" bg={index === 0 ? 'blue.50' : 'gray.50'}>
                              <CardBody>
                                <VStack spacing={2}>
                                  <Text fontSize="2xl" fontWeight="bold" color="blue.500">
                                    {user.totalTickets}
                                  </Text>
                                  <Text fontSize="xs" color="gray.600" noOfLines={2}>
                                    {user.email.split('@')[0]}
                                  </Text>
                                  <Badge size="sm" colorScheme={index === 0 ? 'blue' : 'gray'}>
                                    #{index + 1}
                                  </Badge>
                                </VStack>
                              </CardBody>
                            </Card>
                          ));
                      })()
                      }
                    </Grid>
                  )}
                </VStack>
              </CardBody>
            </Card>
          </VStack>
        );
      case 'reports':
        return (
          <VStack spacing={8} align="stretch">
            <Box>
              <Heading size="lg" mb={2}>Relatórios e Análises</Heading>
              <Text color="gray.600">Análises detalhadas de vendas, performance e dados financeiros</Text>
            </Box>
            
            {/* Filtros de Período */}
            <Card>
              <CardBody>
                <VStack spacing={4}>
                  <Heading size="md">Filtros de Período</Heading>
                  <HStack spacing={4} wrap="wrap">
                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={2}>Data Inicial:</Text>
                      <Input type="date" size="sm" />
                    </Box>
                    <Box>
                      <Text fontSize="sm" fontWeight="medium" mb={2}>Data Final:</Text>
                      <Input type="date" size="sm" />
                    </Box>
                    <Box alignSelf="flex-end">
                      <Button colorScheme="blue" size="sm">Aplicar Filtro</Button>
                    </Box>
                    <Box alignSelf="flex-end">
                      <Button variant="outline" size="sm">Exportar PDF</Button>
                    </Box>
                    <Box alignSelf="flex-end">
                      <Button variant="outline" size="sm">Exportar Excel</Button>
                    </Box>
                  </HStack>
                </VStack>
              </CardBody>
            </Card>

            {/* Resumo Financeiro */}
            <Card>
              <CardBody>
                <VStack spacing={6} align="stretch">
                  <Heading size="md">📊 Resumo Financeiro</Heading>
                  
                  <Grid templateColumns={{ base: '1fr', md: 'repeat(4, 1fr)' }} gap={4}>
                    <Card bg="green.50" borderLeft="4px solid" borderLeftColor="green.500">
                      <CardBody>
                        <Stat>
                          <StatLabel color="green.600">Receita Total</StatLabel>
                          <StatNumber color="green.700" fontSize="xl">
                            R$ {stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </StatNumber>
                          <StatHelpText color="green.500">Valor bruto arrecadado</StatHelpText>
                        </Stat>
                      </CardBody>
                    </Card>
                    
                    <Card bg="blue.50" borderLeft="4px solid" borderLeftColor="blue.500">
                      <CardBody>
                        <Stat>
                          <StatLabel color="blue.600">Tickets Vendidos</StatLabel>
                          <StatNumber color="blue.700" fontSize="xl">{stats.totalTickets}</StatNumber>
                          <StatHelpText color="blue.500">Total de tickets</StatHelpText>
                        </Stat>
                      </CardBody>
                    </Card>
                    
                    <Card bg="purple.50" borderLeft="4px solid" borderLeftColor="purple.500">
                      <CardBody>
                        <Stat>
                          <StatLabel color="purple.600">Ticket Médio</StatLabel>
                          <StatNumber color="purple.700" fontSize="xl">
                            R$ {stats.totalTickets > 0 ? (stats.totalRevenue / stats.totalTickets).toFixed(2) : '0.00'}
                          </StatNumber>
                          <StatHelpText color="purple.500">Valor por ticket</StatHelpText>
                        </Stat>
                      </CardBody>
                    </Card>
                    
                    <Card bg="orange.50" borderLeft="4px solid" borderLeftColor="orange.500">
                      <CardBody>
                        <Stat>
                          <StatLabel color="orange.600">Taxa de Conversão</StatLabel>
                          <StatNumber color="orange.700" fontSize="xl">
                            {tickets.length > 0 ? 
                              `${((tickets.filter(t => t.payment_status === 'paid').length / tickets.length) * 100).toFixed(1)}%` : 
                              '0%'
                            }
                          </StatNumber>
                          <StatHelpText color="orange.500">Pagamentos confirmados</StatHelpText>
                        </Stat>
                      </CardBody>
                    </Card>
                  </Grid>
                </VStack>
              </CardBody>
            </Card>

            {/* Performance por Rifa */}
            <Card>
              <CardBody>
                <VStack spacing={4} align="stretch">
                  <Heading size="md">🎯 Performance por Rifa</Heading>
                  
                  {raffles.length === 0 ? (
                    <Box textAlign="center" py={8}>
                      <Text fontSize="lg" color="gray.500" mb={2}>
                        Nenhuma rifa criada ainda
                      </Text>
                      <Text fontSize="sm" color="gray.400">
                        Crie rifas para ver relatórios de performance
                      </Text>
                    </Box>
                  ) : (
                    <VStack spacing={4} align="stretch">
                      {raffles.map((raffle) => {
                        const raffleTickets = tickets.filter(t => t.raffle_id === raffle.id);
                        const raffleRevenue = raffleTickets.reduce((sum, t) => sum + t.total_paid, 0);
                        const raffleTicketCount = raffleTickets.reduce((sum, t) => sum + t.quantity, 0);
                        const paidTickets = raffleTickets.filter(t => t.payment_status === 'paid').length;
                        const conversionRate = raffleTickets.length > 0 ? (paidTickets / raffleTickets.length) * 100 : 0;
                        
                        return (
                          <Card key={raffle.id} variant="outline">
                            <CardBody>
                              <VStack spacing={4} align="stretch">
                                <HStack justify="space-between">
                                  <VStack align="start" spacing={1}>
                                    <Text fontWeight="bold" fontSize="lg">{raffle.title}</Text>
                                    <HStack spacing={4}>
                                      <Badge colorScheme={raffle.is_active ? 'green' : 'gray'}>
                                        {raffle.is_active ? 'Ativa' : 'Inativa'}
                                      </Badge>
                                      <Text fontSize="sm" color="gray.600">
                                        Criada em {new Date(raffle.created_at).toLocaleDateString('pt-BR')}
                                      </Text>
                                    </HStack>
                                  </VStack>
                                  
                                  <VStack align="end" spacing={1}>
                                    <Text fontSize="xl" fontWeight="bold" color="green.500">
                                      R$ {raffleRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                    </Text>
                                    <Text fontSize="xs" color="gray.500">Receita total</Text>
                                  </VStack>
                                </HStack>
                                
                                <Grid templateColumns="repeat(4, 1fr)" gap={4}>
                                  <Box textAlign="center">
                                    <Text fontSize="2xl" fontWeight="bold" color="blue.500">
                                      {raffleTicketCount}
                                    </Text>
                                    <Text fontSize="xs" color="gray.600">Tickets Vendidos</Text>
                                  </Box>
                                  
                                  <Box textAlign="center">
                                    <Text fontSize="2xl" fontWeight="bold" color="purple.500">
                                      {raffleTickets.length}
                                    </Text>
                                    <Text fontSize="xs" color="gray.600">Compras</Text>
                                  </Box>
                                  
                                  <Box textAlign="center">
                                    <Text fontSize="2xl" fontWeight="bold" color="green.500">
                                      {conversionRate.toFixed(1)}%
                                    </Text>
                                    <Text fontSize="xs" color="gray.600">Conversão</Text>
                                  </Box>
                                  
                                  <Box textAlign="center">
                                    <Text fontSize="2xl" fontWeight="bold" color="orange.500">
                                      R$ {raffle.ticket_price.toFixed(2)}
                                    </Text>
                                    <Text fontSize="xs" color="gray.600">Preço Ticket</Text>
                                  </Box>
                                </Grid>
                              </VStack>
                            </CardBody>
                          </Card>
                        );
                      })}
                    </VStack>
                  )}
                </VStack>
              </CardBody>
            </Card>

            {/* Status de Pagamentos */}
            <Card>
              <CardBody>
                <VStack spacing={4} align="stretch">
                  <Heading size="md">💳 Status de Pagamentos</Heading>
                  
                  {tickets.length === 0 ? (
                    <Box textAlign="center" py={6}>
                      <Text color="gray.500">Nenhum ticket vendido ainda</Text>
                    </Box>
                  ) : (
                    <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={6}>
                      <Card bg="green.50" textAlign="center">
                        <CardBody>
                          <VStack spacing={2}>
                            <Text fontSize="3xl">✅</Text>
                            <Text fontSize="2xl" fontWeight="bold" color="green.600">
                              {tickets.filter(t => t.payment_status === 'paid').length}
                            </Text>
                            <Text fontSize="sm" color="green.600">Pagamentos Confirmados</Text>
                            <Text fontSize="xs" color="gray.600">
                              R$ {tickets
                                .filter(t => t.payment_status === 'paid')
                                .reduce((sum, t) => sum + t.total_paid, 0)
                                .toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                              }
                            </Text>
                          </VStack>
                        </CardBody>
                      </Card>
                      
                      <Card bg="yellow.50" textAlign="center">
                        <CardBody>
                          <VStack spacing={2}>
                            <Text fontSize="3xl">⏳</Text>
                            <Text fontSize="2xl" fontWeight="bold" color="yellow.600">
                              {tickets.filter(t => t.payment_status === 'pending').length}
                            </Text>
                            <Text fontSize="sm" color="yellow.600">Pagamentos Pendentes</Text>
                            <Text fontSize="xs" color="gray.600">
                              R$ {tickets
                                .filter(t => t.payment_status === 'pending')
                                .reduce((sum, t) => sum + t.total_paid, 0)
                                .toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                              }
                            </Text>
                          </VStack>
                        </CardBody>
                      </Card>
                      
                      <Card bg="red.50" textAlign="center">
                        <CardBody>
                          <VStack spacing={2}>
                            <Text fontSize="3xl">❌</Text>
                            <Text fontSize="2xl" fontWeight="bold" color="red.600">
                              {tickets.filter(t => t.payment_status === 'failed').length}
                            </Text>
                            <Text fontSize="sm" color="red.600">Pagamentos Falharam</Text>
                            <Text fontSize="xs" color="gray.600">
                              R$ {tickets
                                .filter(t => t.payment_status === 'failed')
                                .reduce((sum, t) => sum + t.total_paid, 0)
                                .toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                              }
                            </Text>
                          </VStack>
                        </CardBody>
                      </Card>
                    </Grid>
                  )}
                </VStack>
              </CardBody>
            </Card>

            {/* Filtros de Data e Tipo de Relatório */}
            <Card>
              <CardBody>
                <VStack spacing={6}>
                  <Heading size="md">🔍 Filtros do Relatório</Heading>
                  
                  <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={4} w="full">
                    <FormControl>
                      <FormLabel fontSize="sm">Data Inicial</FormLabel>
                      <Input
                        type="date"
                        value={reportStartDate}
                        onChange={(e) => setReportStartDate(e.target.value)}
                        size="sm"
                      />
                    </FormControl>
                    
                    <FormControl>
                      <FormLabel fontSize="sm">Data Final</FormLabel>
                      <Input
                        type="date"
                        value={reportEndDate}
                        onChange={(e) => setReportEndDate(e.target.value)}
                        size="sm"
                      />
                    </FormControl>
                    
                    <FormControl>
                      <FormLabel fontSize="sm">Tipo de Relatório</FormLabel>
                      <select
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value as 'all' | 'sales' | 'buyers' | 'raffles')}
                        style={{
                          padding: '8px',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                          fontSize: '14px',
                          width: '100%'
                        }}
                      >
                        <option value="all">Relatório Completo</option>
                        <option value="sales">Apenas Vendas</option>
                        <option value="buyers">Apenas Compradores</option>
                        <option value="raffles">Apenas Rifas</option>
                      </select>
                    </FormControl>
                  </Grid>
                  
                  {(reportStartDate || reportEndDate) && (
                    <Box p={3} bg="blue.50" borderRadius="md" w="full">
                      <Text fontSize="sm" color="blue.700">
                        📅 <strong>Período selecionado:</strong> {' '}
                        {reportStartDate ? new Date(reportStartDate).toLocaleDateString('pt-BR') : 'Início'} até {' '}
                        {reportEndDate ? new Date(reportEndDate).toLocaleDateString('pt-BR') : 'Hoje'}
                      </Text>
                    </Box>
                  )}
                </VStack>
              </CardBody>
            </Card>

            {/* Ações de Exportação */}
            <Card>
              <CardBody>
                <VStack spacing={6}>
                  <Heading size="md">📄 Exportar Relatórios</Heading>
                  <Text fontSize="sm" color="gray.600" textAlign="center">
                    Exporte relatórios detalhados nos formatos mais populares
                  </Text>
                  
                  <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={4} w="full">
                    <Button 
                      leftIcon={<Text>📊</Text>} 
                      colorScheme="green" 
                      variant="outline"
                      onClick={handleExportExcel}
                      isLoading={isGeneratingReport}
                      loadingText="Gerando..."
                      size="lg"
                      h="60px"
                    >
                      <VStack spacing={1}>
                        <Text fontWeight="bold">Exportar Excel</Text>
                        <Text fontSize="xs" opacity={0.8}>Planilha detalhada</Text>
                      </VStack>
                    </Button>
                    
                    <Button 
                      leftIcon={<Text>📄</Text>} 
                      colorScheme="red" 
                      variant="outline"
                      onClick={handleExportPDF}
                      isLoading={isGeneratingReport}
                      loadingText="Gerando..."
                      size="lg"
                      h="60px"
                    >
                      <VStack spacing={1}>
                        <Text fontWeight="bold">Exportar PDF</Text>
                        <Text fontSize="xs" opacity={0.8}>Relatório visual</Text>
                      </VStack>
                    </Button>
                    
                    <Button 
                      leftIcon={<Text>📋</Text>} 
                      colorScheme="blue"
                      variant="outline"
                      onClick={handleExportCSV}
                      isLoading={isGeneratingReport}
                      loadingText="Gerando..."
                      size="lg"
                      h="60px"
                    >
                      <VStack spacing={1}>
                        <Text fontWeight="bold">Exportar CSV</Text>
                        <Text fontSize="xs" opacity={0.8}>Dados estruturados</Text>
                      </VStack>
                    </Button>
                  </Grid>
                  
                  {reportType !== 'all' && (
                    <Box p={3} bg="green.50" borderRadius="md" w="full">
                      <Text fontSize="sm" color="green.700" textAlign="center">
                        🎯 <strong>Exportação focada:</strong> {' '}
                        {reportType === 'sales' && 'Apenas dados de vendas serão incluídos'}
                        {reportType === 'buyers' && 'Apenas dados de compradores serão incluídos'}
                        {reportType === 'raffles' && 'Apenas dados de rifas serão incluídos'}
                      </Text>
                    </Box>
                  )}
                  
                  <HStack spacing={4} wrap="wrap" justify="center">
                    <Button 
                      leftIcon={<FiCopy />} 
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const { filteredTickets, filteredRaffles } = getFilteredData();
                        const reportData = {
                          periodo: {
                            inicio: reportStartDate || 'Início',
                            fim: reportEndDate || 'Hoje'
                          },
                          resumo: {
                            rifas: filteredRaffles.length,
                            tickets: filteredTickets.reduce((sum, t) => sum + t.quantity, 0),
                            receita: filteredTickets.reduce((sum, t) => sum + t.total_paid, 0),
                            compradores: new Set(filteredTickets.map(t => t.user_id)).size
                          },
                          geradoEm: new Date().toLocaleString('pt-BR')
                        };
                        navigator.clipboard.writeText(JSON.stringify(reportData, null, 2));
                        toast({
                          title: 'Resumo Copiado!',
                          description: 'Dados do resumo copiados para área de transferência',
                          status: 'success',
                          duration: 3000,
                        });
                      }}
                    >
                      Copiar Resumo
                    </Button>
                    
                    <Button 
                      leftIcon={<Text>🔄</Text>} 
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setReportStartDate('');
                        setReportEndDate('');
                        setReportType('all');
                        toast({
                          title: 'Filtros Limpos',
                          description: 'Todos os filtros foram removidos',
                          status: 'info',
                          duration: 2000,
                        });
                      }}
                    >
                      Limpar Filtros
                    </Button>
                  </HStack>
                </VStack>
              </CardBody>
            </Card>
          </VStack>
        );
      default:
        return renderDashboard();
    }
  };

  if (!user || !isAdmin) return null;

  return (
    <AdminLayout
      activeSection={activeSection}
      onSectionChange={setActiveSection}
    >
      {renderContent()}

      {/* Modal para Criar/Editar Rifa */}
      <Modal isOpen={isOpen} onClose={onClose} size="xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            {editingRaffle ? 'Editar Rifa' : 'Nova Rifa'}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel>Título</FormLabel>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Digite o título da rifa"
                />
              </FormControl>

              <FormControl>
                <FormLabel>Descrição</FormLabel>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Digite a descrição da rifa"
                />
              </FormControl>

              <FormControl>
                <FormLabel>URL da Imagem</FormLabel>
                <Input
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="URL da imagem da rifa"
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Preço do Bilhete</FormLabel>
                <Input
                  type="number"
                  value={formData.ticket_price}
                  onChange={(e) => setFormData({ ...formData, ticket_price: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Data de Início</FormLabel>
                <Input
                  type="datetime-local"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Data de Fim</FormLabel>
                <Input
                  type="datetime-local"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                />
              </FormControl>

              <HStack spacing={4} w="full" justify="flex-end">
                <Button variant="ghost" onClick={onClose}>
                  Cancelar
                </Button>
                <Button
                  colorScheme="blue"
                  onClick={editingRaffle ? handleUpdateRaffle : handleCreateRaffle}
                >
                  {editingRaffle ? 'Atualizar' : 'Criar'}
                </Button>
              </HStack>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>
    </AdminLayout>
  );
};

export default AdminPanel;
