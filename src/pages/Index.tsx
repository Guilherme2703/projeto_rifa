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
  useColorModeValue,
  Image,
  Link,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/600.css';
import { FaDice, FaInstagram, FaWhatsapp } from 'react-icons/fa';
import { FiList } from "react-icons/fi";
import { List, ListItem } from "@chakra-ui/react";
import Trofeu from "@/assets/achievement.png";
import Alvo from "@/assets/target.png";
import Cartao from "@/assets/transaction.png";
import Vencedor from "@/assets/Winners-amico.png"
import { useRef } from "react";


// Ira indentificar se o usuário é admin ou não
// e redirecionar para a página correta
// e exibir o conteúdo adequado na página inicial
// Exemplo: se for admin, exibe opções de administração, caso contrário, exibe
const Index = () => {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');
  
  const bgGradient = useColorModeValue(
    'linear(to-br, brand.50, purple.50)',
    'linear(to-br, gray.900, purple.900)'
  );

  return (
    <Box> 
      <Box
        bg={bgColor}
        borderBottom="1px"
        borderColor={borderColor}
        px={6}
        py={4}
        position="fixed"
        top={0}
        left={{ base: 0, lg: '0px' }}
        right={0}
        boxShadow="0 4px 10px rgba(0, 0, 0, 0.1)"
        zIndex={999}
        h="60px"
      >

        {/* Action Buttons */}
        <Flex align="center" justify="space-between" h="full">
        {/* Logo à esquerda */}
        <HStack spacing={{ base: 2, md: 5, lg: 8 }} display={{ base: 'none', md: 'flex' }}>
          <Text fontWeight="bold" fontSize="lg">
            LOGO
          </Text>
            <Button 
              size={{ base: 'sm', md: 'md' }}
              colorScheme="transparent"
              color="gray.600"
              borderRadius="md"
              ml={7}
              _hover={{ bg: 'gray.100' }}
              transition="all .3s ease"
              onClick={() => {
                document.getElementById('funcionalidades')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Funcionalidades
            </Button>

            <Button 
              size={{ base: 'sm', md: 'md' }}
              colorScheme="transparent"
              color="gray.600"
              borderRadius="md"
              _hover={{ bg: 'gray.100' }}
              transition="all .3s ease"
              onClick={() => {
                document.getElementById('quemSomos')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Quem somos
            </Button>
        </HStack>
          {user ? (
            <HStack spacing={4}>
              <Button
                size={{ base: 'sm', md: 'md' }}
                colorScheme="brand"
                onClick={() => navigate(isAdmin ? '/admin' : '/dashboard')}
              >
                {isAdmin ? 'Painel Admin' : 'Minha Área'}
              </Button>
            </HStack>
          ) : (
            <HStack spacing={4}>
              <Button
                size={{ base: 'sm', md: 'md' }}
                colorScheme="brand"
                onClick={() => navigate('/login')}
              >
                Login
              </Button>
            </HStack>
          )}
        </Flex>
      </Box>


       <Container maxW="6xl" py={{ base: '100px', md: '150px' }} px={{ base: 4, md: 6 }}> 
        <VStack spacing={{ base: 8, md: 12 }} align="center" textAlign="center">
          {/* Hero Section */}
          <VStack spacing={{ base: 4, md: 6 }}>
            <Heading
              mt={{ base: 6, md: 12 }}
              size={{ base: 'xl', md: '2xl', lg: '3xl' }}
              color="neutral.800"
              fontFamily="Poppins, sans-serif"
              fontWeight="bold"
            >
              <FaDice size={60}/>
              Jogue com{' '}
              <Text as="span" color="#27498C">
                confiança{'\n'}
              </Text>
              , ganhe com emoção!
              
            </Heading>
            <Text fontSize={{ base: 'md', md: 'lg', lg: 'xl' }} color="gray.600" maxW="2xl" mt={-5} py={"20px"} px={{ base: 4, md: 0 }}>
              A plataforma mais moderna e segura para participar de rifas online.
              Transparência, facilidade e prêmios incríveis te esperando!
            </Text>
          </VStack>

          {/* Features */}
        </VStack>
      </Container> 
      <Box bg="#27498C"  w="100%" minH={{ base: "auto", md: "580px" }} py={{ base: 8, md: 10 }} boxShadow="0 4px 10px rgba(0, 0, 0, 0.3)">
        <Heading
          fontSize={{ base: "xl", md: "2xl", lg: "3xl" }}
          py={{ base: 6, md: 12 }}
          color="gray.200"
          fontFamily="Poppins, sans-serif"
          fontWeight="bold"
          textAlign="center"
          px={{ base: 4, md: 0 }}
        >
          Veja como é simples.
        </Heading>
        <Text 
          mt={{ base: "-20px", md: "-30px" }}
          mb={{ base: 8, md: 14 }}
          fontSize={{ base: "md", md: "lg", lg: "xl" }}
          color="gray.200"
          fontFamily="Poppins, sans-serif"
          textAlign="center"
          px={{ base: 4, md: 0 }}
        >
          Crie sua rifa, adicione os participantes e comece a receber
        </Text>
            <Grid 
              templateColumns={{ base: "1fr", md: "repeat(auto-fit, minmax(280px, 1fr))" }}
              gap={{ base: 6, md: 8 }}
              w="100%"
              maxW={"1200px"}
              mx="auto"
              px={{ base: 4, md: 0 }}
            >
              <Card 
                bg="transparent" 
                borderColor="transparent" 
                shadow="none"
              >
                <CardBody textAlign="center" py={8}>
                  <Image 
                    src={Alvo} 
                    alt="Alvo" 
                    boxSize={{ base: "80px", md: "100px" }} 
                    mx={"auto"}
                    mb={4}
                  />
                  <Heading 
                    color="gray.200" 
                    size="md" 
                    mb={2} 
                    mt={7}
                    fontFamily="Poppins, sans-serif"
                    fontWeight="bold"
                  >
                    Rifas Transparentes
                  </Heading>
                  <Text 
                    color="gray.300" 
                    fontSize="sm" 
                    fontFamily="Poppins, sans-serif"
                  >
                    Sorteios justos e transparentes com total segurança
                  </Text>
                </CardBody>
              </Card>

              <Card
                bg="transparent" 
                borderColor="transparent" 
                shadow="none"
              >
                <CardBody textAlign="center" py={8}>
                <Image 
                  src={Cartao} 
                  alt="Cartao" 
                  boxSize={{ base: "80px", md: "100px" }} 
                  mx={"auto"}
                  mb={4}
                />
                  <Heading
                    color="gray.200" 
                    size="md" 
                    mb={2} 
                    mt={7}
                    fontFamily="Poppins, sans-serif"
                    fontWeight="bold"
                  >
                    Pagamento Seguro
                  </Heading>
                  <Text
                    color="gray.300" 
                    fontSize="sm" 
                    fontFamily="Poppins, sans-serif"
                  >
                    Múltiplas formas de pagamento com total segurança
                  </Text>
                </CardBody>
              </Card>

              <Card
                bg="transparent" 
                borderColor="transparent" 
                shadow="none"
              >
                <CardBody textAlign="center" py={8}>
                <Image 
                  src={Trofeu} 
                  alt="Trofeu" 
                  boxSize={{ base: "80px", md: "100px" }} 
                  mx={"auto"}
                  mb={4}
                />
                  <Heading
                    color="gray.200" 
                    size="md" 
                    mb={2} 
                    mt={7}
                    fontFamily="Poppins, sans-serif"
                    fontWeight="bold"
                  >
                    Prêmios Incríveis
                  </Heading>
                  <Text
                    color="gray.300" 
                    fontSize="sm" 
                    fontFamily="Poppins, sans-serif"
                  >
                    Os melhores prêmios e promoções especiais
                  </Text>
                </CardBody>
              </Card>
            </Grid>
      </Box>
      
      <Box id="funcionalidades">
        <Container maxW="6xl" py={{ base: '80px', md: '150px' }} px={{ base: 4, md: 6 }}> 
          <VStack spacing={{ base: 8, md: 12 }} align="center" textAlign="center"> 
            <VStack spacing={{ base: 4, md: 6 }}>
              <Heading
                fontSize={{ base: "xl", md: "2xl", lg: "3xl" }}
                py={{ base: 6, md: 12 }}
                mt={{ base: -8, md: -16 }}
                color="neutral.800"
                fontFamily="Poppins, sans-serif"
                fontWeight="bold"
                textAlign="center"
              >
                Algumas de nossas funcionalidades
              </Heading>

              <Text 
                fontSize={{ base: "md", md: "lg", lg: "xl" }} 
                color="gray.600" 
                maxW="1xl" 
                mt={{ base: -8, md: -16 }}
                px={{ base: 4, md: 0 }}
              >
                Tudo o que você precisa para fazer e gerenciar suas campanhas em um só lugar!
              </Text>
            </VStack>
          </VStack>
        </Container>

        <Grid 
              templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, 1fr)" }}
              gap={{ base: 6, md: 8 }}
              mt={{ base: -12, md: -20 }}
              mb={{ base: 12, md: 20 }}
              w="100%"
              maxW={"1200px"}
              mx="auto"
              px={{ base: 4, md: 0 }}
        >
              <Card 
                bg="transparent" 
                borderColor="transparent" 
                shadow="none"
              >
                <CardBody textAlign="left" py={8}>
                <FiList size={24} color="#27498C" />
                  <Heading 
                    color="neutral.800" 
                    size="md" 
                    mb={4} 
                    mt={6}
                    fontFamily="Poppins, sans-serif"
                  >
                    Ranking
                  </Heading>
                  <Text 
                    color="gray.600" 
                    fontSize="sm" 
                    fontFamily="Poppins, sans-serif"
                  >
                    Veja quem mais contribuiu para o sucesso da sua campanha.
                  </Text>
                </CardBody>
              </Card>

              <Card
                bg="transparent" 
                borderColor="transparent" 
                shadow="none"
              >
                <CardBody textAlign="left" py={8}>
                <FiList size={24} color="#27498C" />
                  <Heading
                    color="neutral.800" 
                    size="md" 
                    mb={4} 
                    mt={6}
                    fontFamily="Poppins, sans-serif"
                    fontWeight="bold"
                  >
                    Cota premiada
                  </Heading>
                  <Text
                    color="gray.600" 
                    fontSize="sm" 
                    fontFamily="Poppins, sans-serif"
                  >
                    Incentive seus colaboradores com prêmios ao encontrarem as cotas premiadas.
                  </Text>
                </CardBody>
              </Card>

              <Card
                bg="transparent" 
                borderColor="transparent" 
                shadow="none"
              >
                <CardBody textAlign="left" py={8}>
                <FiList size={24} color="#27498C" />
                  <Heading
                    color="neutral.800" 
                    size="md" 
                    mb={4} 
                    mt={6}
                    fontFamily="Poppins, sans-serif"
                    fontWeight="bold"
                  >
                    Histórico
                  </Heading>
                  <Text
                    color="gray.600" 
                    fontSize="sm" 
                    fontFamily="Poppins, sans-serif"
                  >
                    Acompanhe e gerencie todas as contribuições feitas na sua campanha.
                  </Text>
                </CardBody>
              </Card>

              <Card
                bg="transparent" 
                borderColor="transparent" 
                shadow="none"
              >
                <CardBody textAlign="left" py={8}>
                <FiList size={24} color="#27498C" />
                  <Heading
                    color="neutral.800" 
                    size="md" 
                    mb={4} 
                    mt={6}
                    fontFamily="Poppins, sans-serif"
                    fontWeight="bold"
                  >
                    Personalização
                  </Heading>
                  <Text
                    color="gray.600" 
                    fontSize="sm" 
                    fontFamily="Poppins, sans-serif"
                  >
                    Use seu domínio próprio e configure sua logo com facilidade.
                  </Text>
                </CardBody>
              </Card>
        </Grid>

            
      </Box>
      <Box id="quemSomos" bg="#27498C"  w="100%" minH={{ base: "auto", md: "880px" }} py={{ base: 8, md: 10 }} boxShadow="0 4px 10px rgba(0, 0, 0, 0.3)">
        <Heading
          fontSize={{ base: "xl", md: "2xl", lg: "3xl" }}
          py={{ base: 6, md: 12 }}
          color="gray.200"
          fontFamily="Poppins, sans-serif"
          fontWeight="bold"
          textAlign="center"
          px={{ base: 4, md: 0 }}
        >
          Quem Somos
        </Heading>
        <Text 
          mt={{ base: "-20px", md: "-30px" }}
          mb={{ base: 8, md: 12 }}
          fontSize={{ base: "md", md: "sm", lg: "md" }}
          color="gray.200"
          fontFamily="Poppins, sans-serif"
          textAlign="center"
          px={{ base: 4, md: 0 }}
        >
          Somos uma plataforma de rifas online criada para transformar sorteios em experiências seguras, transparentes e emocionantes.<br/>
          Nosso objetivo é unir pessoas em torno de prêmios incríveis, oferecendo praticidade para quem organiza e confiança para quem participa. 
        </Text>
        <Grid
          templateColumns={{ base: "1fr", lg: "1fr 1fr" }}
          gap={8}
          alignItems="center"
          mt={8}
        >
          {/* Coluna da esquerda: texto + lista */}
          <Box>
            <Text 
              mt={{ base: 4, md: 6 }}
              mb={{ base: 3, md: 5 }}
              ml={{ base: 4, md: "90px" }}
              fontSize={{ base: "lg", md: "xl", lg: "2xl" }}
              color="gray.200"
              fontFamily="Poppins, sans-serif"
              textAlign="left"
            >
              Aqui você encontra:
            </Text>
            
            <List 
              color="gray.200" 
              spacing={3} 
              styleType="disc"
              fontFamily="Poppins, sans-serif" 
              ml={{ base: 6, md: "100px" }}
              fontSize={{ base: "sm", md: "13px" }}
              pr={{ base: 4, md: 0 }}
            >
              <ListItem>
                <Text as="span" fontWeight="bold" color="gray.50">Transparência </Text>
                em todos os sorteios, com regras claras e resultados justos.
              </ListItem>
              <ListItem>
                <Text as="span" fontWeight="bold" color="gray.50">Segurança </Text>
                nos pagamentos e no gerenciamento das rifas.
              </ListItem>
              <ListItem>
                <Text as="span" fontWeight="bold" color="gray.50">Facilidade </Text>
                de uso, permitindo criar e gerenciar rifas de forma simples e rápida.
              </ListItem>
              <ListItem>
                <Text as="span" fontWeight="bold" color="gray.50">Diversão </Text>
                e emoção, com prêmios que encantam e motivam os participantes.
              </ListItem>
            </List>

            <Text 
              ml={{ base: 4, md: "80px" }}
              mt={{ base: 4, lg: "25px" }}
              mb={{ base: 8, md: 12 }}
              fontSize={{ base: "sm", md: "13px" }}
              color="gray.200"
              fontFamily="Poppins, sans-serif"
              textAlign="left"
              pr={{ base: 4, md: 0 }}
            >
              Acreditamos que cada rifa deve ser uma oportunidade de sonhar e ganhar.<br/>
              Por isso, trabalhamos para oferecer a melhor experiência possível,<br/> garantindo credibilidade e confiança em cada sorteio. 
            </Text>
          </Box>

          {/* Coluna da direita: imagem, só aparece no desktop */}
          <Box display={{ base: "none", lg: "block" }} textAlign="center">
            <Image 
              src={Vencedor} 
              alt="Vencedor" 
              boxSize={{ md: "300px", lg: "350px" }}
              objectFit="contain"
              mx="auto"
            />
          </Box>
        </Grid>

        <Text 
          fontWeight="bold" 
          fontSize={{ base: "md", md: "lg" }}
          textAlign="center"
          mt={{ base: 16, md: 32 }}
          mb={{ base: 8, md: 12 }}
          color="gray.200"
          fontFamily="Poppins, sans-serif"
        >
            LOGO
        </Text>
        <Grid 
          templateColumns="1fr"
          gap={1}
          mt={'-12px'}
          w="100%"
          maxW={"1200px"}
          mx="auto"
          px={{ base: 4, md: 0 }}
        >
             <HStack spacing={{ base: 4, md: 7 }} justify="center" flexWrap="wrap">
              <Link
                color="gray.300"
                fontSize="sm"
                fontFamily="Poppins, sans-serif"
              >
                Suporte
              </Link>

              <Link
                color="gray.300"
                fontSize="sm"
                fontFamily="Poppins, sans-serif"
              >
                Termos de Uso
              </Link>

              <Link
                color="gray.300"
                fontSize="sm"
                fontFamily="Poppins, sans-serif"
              >
                Política de Privacidade
              </Link>
            </HStack>
        </Grid>
        
        <Grid 
          templateColumns="1fr"
          gap={1}
          mt={{ base: 12, md: 20 }}
          w="100%"
          maxW={"1200px"}
          mx="auto"
          px={{ base: 4, md: 0 }}
        >
             <HStack spacing={{ base: 4, md: 7 }} justify="center">
              <Link
                color="gray.300"
                fontSize="sm"
                fontFamily="Poppins, sans-serif"
              >
                <FaInstagram size={24} color="#E1306C" />
              </Link>

              <Link
                color="gray.300"
                fontSize="sm"
                fontFamily="Poppins, sans-serif"
              >
                <FaWhatsapp size={24} color="#25D366" />    
              </Link>

            </HStack>
        </Grid>
      </Box>    
    </Box>
  );
};

export default Index;
