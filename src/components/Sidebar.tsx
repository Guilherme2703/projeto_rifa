import React, { useState, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Icon,
  useColorModeValue,
  Flex,
  Divider,
  Avatar,
  Badge,
  useColorMode,
  IconButton,
  Tooltip,
} from '@chakra-ui/react';
import {
  FiHome,
  FiGrid,
  FiPlus,
  FiUsers,
  FiTrendingUp,
  FiBarChart,
  FiLogOut,
  FiMoon,
  FiSun,
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  onLogout: () => void;
}

interface NavItemProps {
  icon: any;
  label: string;
  isActive: boolean;
  onClick: () => void;
  badge?: number;
}

const NavItem: React.FC<NavItemProps> = ({ icon, label, isActive, onClick, badge }) => {
  const bgColor = useColorModeValue('blue.50', 'blue.900');
  const activeBg = useColorModeValue('blue.100', 'blue.800');
  const activeColor = useColorModeValue('blue.600', 'blue.300');
  const textColor = useColorModeValue('gray.700', 'gray.200');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');

  // Tooltips informativos para cada seção
  const getTooltipText = (label: string) => {
    switch (label) {
      case 'Dashboard': return 'Visão geral e métricas principais';
      case 'Minhas Rifas': return 'Gerenciar rifas existentes';
      case 'Nova Rifa': return 'Criar uma nova rifa';
      case 'Compradores': return 'Visualizar e gerenciar compradores';
      case 'Ranking': return 'Top compradores e estatísticas';
      case 'Relatórios': return 'Análises e exportação de dados';
      default: return label;
    }
  };

  return (
    <Tooltip 
      label={getTooltipText(label)} 
      placement="right" 
      hasArrow
      bg="gray.700"
      color="white"
      fontSize="sm"
      borderRadius="md"
      px={3}
      py={2}
    >
      <Box
        w="full"
        p={3}
        borderRadius="lg"
        cursor="pointer"
        bg={isActive ? activeBg : 'transparent'}
        color={isActive ? activeColor : textColor}
        _hover={{ 
          bg: isActive ? activeBg : hoverBg,
          transform: 'translateX(2px)',
          shadow: 'sm'
        }}
        transition="all 0.3s ease"
        onClick={onClick}
        position="relative"
        overflow="hidden"
        _before={{
          content: '""',
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: '3px',
          bg: activeColor,
          opacity: isActive ? 1 : 0,
          transition: 'opacity 0.3s ease'
        }}
      >
        <HStack spacing={3}>
          <Icon as={icon} boxSize={5} />
          <Text fontWeight={isActive ? 'semibold' : 'medium'} fontSize="sm">
            {label}
          </Text>
          {badge && badge > 0 && (
            <Badge 
              colorScheme="red" 
              borderRadius="full" 
              fontSize="xs"
              animation="pulse 2s infinite"
            >
              {badge}
            </Badge>
          )}
        </HStack>
      </Box>
    </Tooltip>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ activeSection, onSectionChange, onLogout }) => {
  const { user } = useAuth();
  const { colorMode, toggleColorMode } = useColorMode();
  
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.600', 'gray.400');

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FiHome },
    { id: 'raffles', label: 'Minhas Rifas', icon: FiGrid },
    { id: 'new-raffle', label: 'Nova Rifa', icon: FiPlus },
    { id: 'buyers', label: 'Compradores', icon: FiUsers },
    { id: 'ranking', label: 'Ranking', icon: FiTrendingUp },
    { id: 'reports', label: 'Relatórios', icon: FiBarChart },
  ];

  return (
    <Box
      w="280px"
      h="100vh"
      bg={bgColor}
      borderRight="1px"
      borderColor={borderColor}
      position="fixed"
      left={0}
      top={0}
      zIndex={1000}
      display={{ base: 'none', lg: 'block' }}
    >
      <VStack spacing={0} align="stretch" h="full">
        {/* Header da Sidebar */}
        <Box p={6} borderBottom="1px" borderColor={borderColor}>
          <HStack spacing={3}>
            <Avatar size="sm" name="Admin" bg="blue.500" />
            <Box flex={1}>
              <Text fontWeight="bold" fontSize="sm" color={textColor}>
                Admin Panel
              </Text>
              <Text fontSize="xs" color={textColor} opacity={0.7}>
                {user?.email || 'admin@rifa.com'}
              </Text>
            </Box>
            <IconButton
              aria-label="Toggle color mode"
              icon={colorMode === 'light' ? <FiMoon /> : <FiSun />}
              size="sm"
              variant="ghost"
              onClick={toggleColorMode}
            />
          </HStack>
        </Box>

        {/* Navegação Principal */}
        <Box flex={1} p={4}>
          <VStack spacing={1} align="stretch">
            <Text
              fontSize="xs"
              fontWeight="semibold"
              color={textColor}
              textTransform="uppercase"
              letterSpacing="wide"
              mb={2}
            >
              Navegação
            </Text>
            
            {navigationItems.map((item) => (
              <NavItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                isActive={activeSection === item.id}
                onClick={() => onSectionChange(item.id)}
              />
            ))}
          </VStack>
        </Box>

        {/* Footer da Sidebar */}
        <Box p={4} borderTop="1px" borderColor={borderColor}>
          <NavItem
            icon={FiLogOut}
            label="Sair"
            isActive={false}
            onClick={onLogout}
          />
        </Box>
      </VStack>
    </Box>
  );
};

export default Sidebar;
