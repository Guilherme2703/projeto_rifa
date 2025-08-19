import {
  Box,
  Container,
  Flex,
  Heading,
  Text,
  VStack,
  HStack,
  Input,
  InputGroup,
  InputLeftElement,
  Button,
  FormControl,
  FormLabel,
  FormErrorMessage,
  useToast,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Card,
  CardBody,
  useColorModeValue,
  Icon,
  Divider,
} from '@chakra-ui/react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmailIcon, LockIcon, AtSignIcon, CalendarIcon, PhoneIcon } from '@chakra-ui/icons';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import bcrypt from 'bcryptjs';

const Login = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isAdmin } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  
  // Login states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginType, setLoginType] = useState<'user' | 'admin'>('user');
  
  // Register states
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    phone: '',
    birthdate: '',
    password: '',
    confirmPassword: '',
  });

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (isAdmin) {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, isAdmin, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Login simplificado - apenas autenticação nativa do Supabase
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      });

      if (authError) {
        throw new Error('Email ou senha incorretos');
      }

      toast({
        title: 'Login realizado com sucesso!',
        description: 'Bem-vindo!',
        status: 'success',
        duration: 3000,
      });

      // Redirecionar baseado no email (temporário)
      if (loginEmail === 'admin@rifa.com') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (error: any) {
      toast({
        title: 'Erro no login',
        description: error.message,
        status: 'error',
        duration: 5000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: 'Erro',
        description: 'As senhas não coincidem',
        status: 'error',
        duration: 3000,
      });
      return;
    }

    setIsLoading(true);

    try {
      // Cadastro ultra-simplificado para evitar erro 500
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: registerData.email,
        password: registerData.password
      });

      if (authError) throw authError;

      toast({
        title: 'Cadastro realizado com sucesso!',
        description: 'Você já pode fazer login.',
        status: 'success',
        duration: 5000,
      });

      // Reset form
      setRegisterData({
        name: '',
        email: '',
        phone: '',
        birthdate: '',
        password: '',
        confirmPassword: '',
      });
    } catch (error: any) {
      toast({
        title: 'Erro no cadastro',
        description: error.message,
        status: 'error',
        duration: 5000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container maxW="md" py={12}>
      <VStack spacing={8} align="center">
        <Box textAlign="center">
          <Heading
            size="2xl"
            bgGradient="linear(to-r, brand.400, brand.600)"
            bgClip="text"
            mb={2}
          >
            🎲 Sistema de Rifas
          </Heading>
          <Text color="gray.500" fontSize="lg">
            Participe das melhores rifas online
          </Text>
        </Box>

        <Card w="full" bg={bgColor} borderColor={borderColor}>
          <CardBody>
            <Tabs variant="soft-rounded" colorScheme="brand">
              <TabList mb={6}>
                <Tab flex={1}>Entrar</Tab>
                <Tab flex={1}>Cadastrar</Tab>
              </TabList>

              <TabPanels>
                {/* Login Tab */}
                <TabPanel px={0}>
                  <form onSubmit={handleLogin}>
                    <VStack spacing={4}>
                      <FormControl>
                        <FormLabel>Tipo de usuário</FormLabel>
                        <HStack>
                          <Button
                            variant={loginType === 'user' ? 'solid' : 'outline'}
                            colorScheme="brand"
                            onClick={() => setLoginType('user')}
                            flex={1}
                          >
                            Usuário
                          </Button>
                          <Button
                            variant={loginType === 'admin' ? 'solid' : 'outline'}
                            colorScheme="brand"
                            onClick={() => setLoginType('admin')}
                            flex={1}
                          >
                            Admin
                          </Button>
                        </HStack>
                      </FormControl>

                      <FormControl isRequired>
                        <FormLabel>Email</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <EmailIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type="email"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            placeholder="seu@email.com"
                          />
                        </InputGroup>
                      </FormControl>

                      <FormControl isRequired>
                        <FormLabel>Senha</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <LockIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type="password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="••••••••"
                          />
                        </InputGroup>
                      </FormControl>

                      <Button
                        type="submit"
                        colorScheme="brand"
                        size="lg"
                        w="full"
                        isLoading={isLoading}
                        loadingText="Entrando..."
                      >
                        Entrar
                      </Button>
                    </VStack>
                  </form>
                </TabPanel>

                {/* Register Tab */}
                <TabPanel px={0}>
                  <form onSubmit={handleRegister}>
                    <VStack spacing={4}>
                      <FormControl isRequired>
                        <FormLabel>Nome completo</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <AtSignIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            value={registerData.name}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="Seu nome completo"
                          />
                        </InputGroup>
                      </FormControl>

                      <FormControl isRequired>
                        <FormLabel>Email</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <EmailIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type="email"
                            value={registerData.email}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, email: e.target.value }))}
                            placeholder="seu@email.com"
                          />
                        </InputGroup>
                      </FormControl>

                      <FormControl>
                        <FormLabel>Telefone</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <PhoneIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            value={registerData.phone}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, phone: e.target.value }))}
                            placeholder="(11) 99999-9999"
                          />
                        </InputGroup>
                      </FormControl>

                      <FormControl>
                        <FormLabel>Data de nascimento</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <CalendarIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type="date"
                            value={registerData.birthdate}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, birthdate: e.target.value }))}
                          />
                        </InputGroup>
                      </FormControl>

                      <FormControl isRequired>
                        <FormLabel>Senha</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <LockIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type="password"
                            value={registerData.password}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, password: e.target.value }))}
                            placeholder="••••••••"
                          />
                        </InputGroup>
                      </FormControl>

                      <FormControl isRequired>
                        <FormLabel>Confirmar senha</FormLabel>
                        <InputGroup>
                          <InputLeftElement>
                            <LockIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type="password"
                            value={registerData.confirmPassword}
                            onChange={(e) => setRegisterData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                            placeholder="••••••••"
                          />
                        </InputGroup>
                      </FormControl>

                      <Button
                        type="submit"
                        colorScheme="brand"
                        size="lg"
                        w="full"
                        isLoading={isLoading}
                        loadingText="Cadastrando..."
                      >
                        Cadastrar
                      </Button>
                    </VStack>
                  </form>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </CardBody>
        </Card>

        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          leftIcon={<Icon as={() => <span>🏠</span>} />}
        >
          Voltar ao início
        </Button>
      </VStack>
    </Container>
  );
};

export default Login;