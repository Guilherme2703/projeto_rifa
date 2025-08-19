import React from 'react';
import {
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  VStack,
  HStack,
  Text,
  Icon,
  useColorModeValue,
  Avatar,
  Badge,
  useColorMode,
  IconButton,
  Box,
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

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: string;
  onSectionChange: (section: string) => void;
  onLogout: () => void;
}

interface MobileNavItemProps {
  icon: any;
  label: string;
  isActive: boolean;
  onClick: () => void;
  badge?: number;
  onClose: () => void;
}

const MobileNavItem: React.FC<MobileNavItemProps> = ({ 
  icon, 
  label, 
  isActive, 
  onClick, 
  badge, 
  onClose 
}) => {
  const activeBg = useColorModeValue('blue.100', 'blue.800');
  const activeColor = useColorModeValue('blue.600', 'blue.300');
  const textColor = useColorModeValue('gray.700', 'gray.200');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');

  const handleClick = () => {
    onClick();
    onClose(); // Fecha o drawer após selecionar
  };

  return (
    <Box
      w="full"
      p={4}
      borderRadius="lg"
      cursor="pointer"
      bg={isActive ? activeBg : 'transparent'}
      color={isActive ? activeColor : textColor}
      _hover={{ 
        bg: isActive ? activeBg : hoverBg,
        transform: 'scale(1.02)',
        shadow: 'md'
      }}
      _active={{
        transform: 'scale(0.98)'
      }}
      transition="all 0.3s ease"
      onClick={handleClick}
      position="relative"
      overflow="hidden"
      _before={{
        content: '""',
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: '4px',
        bg: activeColor,
        opacity: isActive ? 1 : 0,
        transition: 'opacity 0.3s ease'
      }}
    >
      <HStack spacing={4}>
        <Icon 
          as={icon} 
          boxSize={6}
          transition="transform 0.2s ease"
          _groupHover={{ transform: 'rotate(5deg)' }}
        />
        <Text fontWeight={isActive ? 'semibold' : 'medium'} fontSize="md">
          {label}
        </Text>
        {badge && badge > 0 && (
          <Badge 
            colorScheme="red" 
            borderRadius="full" 
            fontSize="xs"
            animation="pulse 2s infinite"
            ml="auto"
          >
            {badge}
          </Badge>
        )}
      </HStack>
    </Box>
  );
};

const MobileSidebar: React.FC<MobileSidebarProps> = ({ 
  isOpen, 
  onClose, 
  activeSection, 
  onSectionChange, 
  onLogout 
}) => {
  const { user } = useAuth();
  const { colorMode, toggleColorMode } = useColorMode();
  
  const textColor = useColorModeValue('gray.600', 'gray.400');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FiHome },
    { id: 'raffles', label: 'Minhas Rifas', icon: FiGrid },
    { id: 'new-raffle', label: 'Nova Rifa', icon: FiPlus },
    { id: 'buyers', label: 'Compradores', icon: FiUsers },
    { id: 'ranking', label: 'Ranking', icon: FiTrendingUp },
    { id: 'reports', label: 'Relatórios', icon: FiBarChart },
  ];

  const handleLogout = () => {
    onLogout();
    onClose();
  };

  return (
    <Drawer 
      isOpen={isOpen} 
      placement="left" 
      onClose={onClose} 
      size="sm"
    >
      <DrawerOverlay 
        bg="blackAlpha.300"
        backdropFilter="blur(10px)"
      />
      <DrawerContent
        bg={useColorModeValue('white', 'gray.800')}
        shadow="2xl"
      >
        <DrawerCloseButton />
        
        <DrawerHeader borderBottomWidth="1px" borderColor={borderColor}>
          <HStack spacing={3}>
            <Avatar size="sm" name="Admin" bg="blue.500" />
            <Box flex={1}>
              <Text fontWeight="bold" fontSize="md" color={textColor}>
                Admin Panel
              </Text>
              <Text fontSize="sm" color={textColor} opacity={0.7}>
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
        </DrawerHeader>

        <DrawerBody p={4}>
          <VStack spacing={2} align="stretch">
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
              <MobileNavItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                isActive={activeSection === item.id}
                onClick={() => onSectionChange(item.id)}
                onClose={onClose}
              />
            ))}

            {/* Separador */}
            <Box py={4}>
              <Box h="1px" bg={borderColor} />
            </Box>

            {/* Logout */}
            <MobileNavItem
              icon={FiLogOut}
              label="Sair"
              isActive={false}
              onClick={handleLogout}
              onClose={onClose}
            />
          </VStack>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};

export default MobileSidebar;
