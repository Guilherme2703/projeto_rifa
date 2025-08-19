import {
  Box,
  Container,
  Flex,
  Heading,
  Text,
  VStack,
  HStack,
  Button,
  Card,
  CardBody,
  Grid,
  Image,
  Badge,
  useToast,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  NumberIncrementStepper,
  NumberDecrementStepper,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
} from '@chakra-ui/react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface Raffle {
  id: string;
  title: string;
  description: string;
  image_url: string;
  ticket_price: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

interface Ticket {
  id: string;
  quantity: number;
  total_paid: number;
  payment_status: string;
  created_at: string;
  raffle: {
    title: string;
    ticket_price: number;
  };
}

interface Promotion {
  id: string;
  min_quantity: number;
  discount_percentage: number;
}

const UserDashboard = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, signOut } = useAuth();
  const { isOpen, onOpen, onClose } = useDisclosure();
  
  const [raffles, setRaffles] = useState<Raffle[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedRaffle, setSelectedRaffle] = useState<Raffle | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    fetchRaffles();
    fetchUserTickets();
  }, [user, navigate]);

  const fetchRaffles = async () => {
    try {
      const { data, error } = await supabase
        .from('raffles')
        .select('*')
        .eq('is_active', true)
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

  const fetchUserTickets = async () => {
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select(`
          *,
          raffle:raffles(title, ticket_price)
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTickets(data || []);
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar tickets',
        description: error.message,
        status: 'error',
        duration: 3000,
      });
    }
  };

  const fetchPromotions = async (raffleId: string) => {
    try {
      const { data, error } = await supabase
        .from('promotions')
        .select('*')
        .eq('raffle_id', raffleId)
        .order('min_quantity', { ascending: true });

      if (error) throw error;
      setPromotions(data || []);
    } catch (error: any) {
      setPromotions([]);
    }
  };

  const openBuyModal = (raffle: Raffle) => {
    setSelectedRaffle(raffle);
    setQuantity(1);
    fetchPromotions(raffle.id);
    onOpen();
  };

  const calculateDiscount = () => {
    const applicablePromotion = promotions
      .filter(p => quantity >= p.min_quantity)
      .sort((a, b) => b.discount_percentage - a.discount_percentage)[0];

    return applicablePromotion ? applicablePromotion.discount_percentage : 0;
  };

  const calculateTotal = () => {
    if (!selectedRaffle) return 0;
    
    const subtotal = selectedRaffle.ticket_price * quantity;
    const discount = calculateDiscount();
    return subtotal * (1 - discount / 100);
  };

  const handleBuyTickets = async () => {
    if (!selectedRaffle || !user) return;

    setIsLoading(true);

    try {
      const total = calculateTotal();

      const { error } = await supabase
        .from('tickets')
        .insert({
          user_id: user.id,
          raffle_id: selectedRaffle.id,
          quantity,
          total_paid: total,
          payment_status: 'paid', // Simulando pagamento aprovado
        });

      if (error) throw error;

      toast({
        title: 'Tickets comprados com sucesso!',
        description: `Você comprou ${quantity} ticket(s) por R$ ${total.toFixed(2)}`,
        status: 'success',
        duration: 5000,
      });

      onClose();
      fetchUserTickets();
    } catch (error: any) {
      toast({
        title: 'Erro ao comprar tickets',
        description: error.message,
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const totalSpent = tickets
    .filter(t => t.payment_status === 'paid')
    .reduce((sum, t) => sum + t.total_paid, 0);

  const totalTickets = tickets
    .filter(t => t.payment_status === 'paid')
    .reduce((sum, t) => sum + t.quantity, 0);

  if (!user) return null;

  return (
    <Container maxW="6xl" py={8}>
      {/* Header */}
      <Flex justify="space-between" align="center" mb={8}>
        <VStack align="start" spacing={2}>
          <Heading size="xl" color="brand.600">
            🎲 Área do Participante
          </Heading>
          <Text color="gray.500">
            Bem-vindo de volta! Confira as rifas disponíveis
          </Text>
        </VStack>
        <HStack>
          <Button variant="outline" onClick={() => navigate('/')}>
            Início
          </Button>
          <Button variant="outline" onClick={signOut}>
            Sair
          </Button>
        </HStack>
      </Flex>

      <Tabs colorScheme="brand" variant="enclosed">
        <TabList>
          <Tab>Rifas Disponíveis</Tab>
          <Tab>Meus Tickets</Tab>
          <Tab>Estatísticas</Tab>
        </TabList>

        <TabPanels>
          {/* Rifas Disponíveis */}
          <TabPanel px={0}>
            {raffles.length === 0 ? (
              <Card>
                <CardBody textAlign="center" py={12}>
                  <Text fontSize="lg" color="gray.500">
                    Nenhuma rifa disponível no momento
                  </Text>
                </CardBody>
              </Card>
            ) : (
              <Grid templateColumns="repeat(auto-fill, minmax(350px, 1fr))" gap={6}>
                {raffles.map((raffle) => (
                  <Card key={raffle.id} overflow="hidden">
                    <Box position="relative">
                      {raffle.image_url && (
                        <Image
                          src={raffle.image_url}
                          alt={raffle.title}
                          h="200px"
                          w="full"
                          objectFit="cover"
                        />
                      )}
                      <Badge
                        position="absolute"
                        top={2}
                        right={2}
                        colorScheme="green"
                        px={2}
                        py={1}
                      >
                        Ativa
                      </Badge>
                    </Box>
                    
                    <CardBody>
                      <VStack align="start" spacing={3}>
                        <Heading size="md" noOfLines={2}>
                          {raffle.title}
                        </Heading>
                        
                        <Text color="gray.600" noOfLines={3}>
                          {raffle.description}
                        </Text>
                        
                        <HStack justify="space-between" w="full">
                          <VStack align="start" spacing={0}>
                            <Text fontSize="sm" color="gray.500">
                              Valor do ticket
                            </Text>
                            <Text fontSize="xl" fontWeight="bold" color="brand.500">
                              R$ {raffle.ticket_price.toFixed(2)}
                            </Text>
                          </VStack>
                          
                          <VStack align="end" spacing={0}>
                            <Text fontSize="sm" color="gray.500">
                              Termina em
                            </Text>
                            <Text fontSize="sm" fontWeight="medium">
                              {new Date(raffle.end_date).toLocaleDateString('pt-BR')}
                            </Text>
                          </VStack>
                        </HStack>
                        
                        <Button
                          colorScheme="brand"
                          size="lg"
                          w="full"
                          onClick={() => openBuyModal(raffle)}
                        >
                          Participar da Rifa
                        </Button>
                      </VStack>
                    </CardBody>
                  </Card>
                ))}
              </Grid>
            )}
          </TabPanel>

          {/* Meus Tickets */}
          <TabPanel px={0}>
            {tickets.length === 0 ? (
              <Card>
                <CardBody textAlign="center" py={12}>
                  <Text fontSize="lg" color="gray.500" mb={4}>
                    Você ainda não possui tickets
                  </Text>
                  <Button colorScheme="brand" onClick={() => navigate('/dashboard')}>
                    Comprar primeiro ticket
                  </Button>
                </CardBody>
              </Card>
            ) : (
              <Card>
                <CardBody>
                  <TableContainer>
                    <Table variant="simple">
                      <Thead>
                        <Tr>
                          <Th>Rifa</Th>
                          <Th>Quantidade</Th>
                          <Th>Total Pago</Th>
                          <Th>Status</Th>
                          <Th>Data</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        {tickets.map((ticket) => (
                          <Tr key={ticket.id}>
                            <Td fontWeight="medium">
                              {ticket.raffle?.title || 'Rifa não encontrada'}
                            </Td>
                            <Td>{ticket.quantity}</Td>
                            <Td color="brand.500" fontWeight="bold">
                              R$ {ticket.total_paid.toFixed(2)}
                            </Td>
                            <Td>
                              <Badge
                                colorScheme={
                                  ticket.payment_status === 'paid' ? 'green' :
                                  ticket.payment_status === 'pending' ? 'yellow' : 'red'
                                }
                              >
                                {ticket.payment_status === 'paid' ? 'Pago' :
                                 ticket.payment_status === 'pending' ? 'Pendente' : 'Falhou'}
                              </Badge>
                            </Td>
                            <Td>
                              {new Date(ticket.created_at).toLocaleDateString('pt-BR')}
                            </Td>
                          </Tr>
                        ))}
                      </Tbody>
                    </Table>
                  </TableContainer>
                </CardBody>
              </Card>
            )}
          </TabPanel>

          {/* Estatísticas */}
          <TabPanel px={0}>
            <Grid templateColumns="repeat(auto-fit, minmax(250px, 1fr))" gap={6}>
              <Card>
                <CardBody>
                  <Stat>
                    <StatLabel>Total Gasto</StatLabel>
                    <StatNumber color="brand.500">
                      R$ {totalSpent.toFixed(2)}
                    </StatNumber>
                    <StatHelpText>Em todas as rifas</StatHelpText>
                  </Stat>
                </CardBody>
              </Card>

              <Card>
                <CardBody>
                  <Stat>
                    <StatLabel>Total de Tickets</StatLabel>
                    <StatNumber color="green.500">
                      {totalTickets}
                    </StatNumber>
                    <StatHelpText>Tickets comprados</StatHelpText>
                  </Stat>
                </CardBody>
              </Card>

              <Card>
                <CardBody>
                  <Stat>
                    <StatLabel>Rifas Participadas</StatLabel>
                    <StatNumber color="blue.500">
                      {new Set(tickets.map(t => t.raffle)).size}
                    </StatNumber>
                    <StatHelpText>Rifas diferentes</StatHelpText>
                  </Stat>
                </CardBody>
              </Card>
            </Grid>
          </TabPanel>
        </TabPanels>
      </Tabs>

      {/* Buy Tickets Modal */}
      <Modal isOpen={isOpen} onClose={onClose} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            Comprar Tickets - {selectedRaffle?.title}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <VStack spacing={6}>
              <Box w="full">
                <Text fontSize="lg" fontWeight="medium" mb={2}>
                  Quantidade de tickets
                </Text>
                <NumberInput
                  value={quantity}
                  onChange={(_, value) => setQuantity(value || 1)}
                  min={1}
                  max={1000}
                >
                  <NumberInputField />
                  <NumberInputStepper>
                    <NumberIncrementStepper />
                    <NumberDecrementStepper />
                  </NumberInputStepper>
                </NumberInput>
              </Box>

              {promotions.length > 0 && (
                <Box w="full">
                  <Text fontSize="md" fontWeight="medium" mb={2}>
                    Promoções Disponíveis
                  </Text>
                  <VStack spacing={2} align="start">
                    {promotions.map((promo) => (
                      <Badge
                        key={promo.id}
                        colorScheme={quantity >= promo.min_quantity ? 'green' : 'gray'}
                        p={2}
                        borderRadius="md"
                      >
                        {promo.min_quantity}+ tickets = {promo.discount_percentage}% de desconto
                      </Badge>
                    ))}
                  </VStack>
                </Box>
              )}

              <Box w="full" bg="gray.50" p={4} borderRadius="md">
                <Grid templateColumns="1fr 1fr" gap={4}>
                  <VStack align="start" spacing={1}>
                    <Text fontSize="sm" color="gray.600">
                      Valor unitário
                    </Text>
                    <Text fontWeight="bold">
                      R$ {selectedRaffle?.ticket_price.toFixed(2)}
                    </Text>
                  </VStack>
                  
                  <VStack align="start" spacing={1}>
                    <Text fontSize="sm" color="gray.600">
                      Subtotal
                    </Text>
                    <Text fontWeight="bold">
                      R$ {((selectedRaffle?.ticket_price || 0) * quantity).toFixed(2)}
                    </Text>
                  </VStack>
                  
                  {calculateDiscount() > 0 && (
                    <>
                      <VStack align="start" spacing={1}>
                        <Text fontSize="sm" color="gray.600">
                          Desconto
                        </Text>
                        <Text fontWeight="bold" color="green.500">
                          -{calculateDiscount()}%
                        </Text>
                      </VStack>
                      
                      <VStack align="start" spacing={1}>
                        <Text fontSize="sm" color="gray.600">
                          Economia
                        </Text>
                        <Text fontWeight="bold" color="green.500">
                          R$ {(((selectedRaffle?.ticket_price || 0) * quantity) - calculateTotal()).toFixed(2)}
                        </Text>
                      </VStack>
                    </>
                  )}
                </Grid>
                
                <Box borderTop="1px" borderColor="gray.200" pt={4} mt={4}>
                  <HStack justify="space-between">
                    <Text fontSize="lg" fontWeight="bold">
                      Total a pagar:
                    </Text>
                    <Text fontSize="xl" fontWeight="bold" color="brand.500">
                      R$ {calculateTotal().toFixed(2)}
                    </Text>
                  </HStack>
                </Box>
              </Box>

              <HStack spacing={3} w="full" justify="flex-end">
                <Button variant="ghost" onClick={onClose}>
                  Cancelar
                </Button>
                <Button
                  colorScheme="brand"
                  size="lg"
                  onClick={handleBuyTickets}
                  isLoading={isLoading}
                  loadingText="Processando..."
                >
                  Comprar Tickets
                </Button>
              </HStack>
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Container>
  );
};

export default UserDashboard;