import React from 'react';
import {
  Box,
  Flex,
  HStack,
  Text,
  IconButton,
  useColorModeValue,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Badge,
  Avatar,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  useColorMode,
} from '@chakra-ui/react';
import {
  FiMenu,
  FiMoon,
  FiSun,
  FiUser,
  FiSettings,
  FiLogOut,
  FiBell,
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';

interface HeaderProps {
  onMenuClick: () => void;
  activeSection: string;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick, activeSection, onLogout }) => {
  const { user } = useAuth();
  const { colorMode, toggleColorMode } = useColorMode();
  
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const textColor = useColorModeValue('gray.700', 'gray.200');

  const getSectionTitle = (section: string) => {
    const titles: { [key: string]: string } = {
      'dashboard': 'Dashboard',
      'raffles': 'Minhas Rifas',
      'new-raffle': 'Nova Rifa',
      'buyers': 'Compradores',
      'ranking': 'Ranking',
      'reports': 'Relatórios',
    };
    return titles[section] || 'Dashboard';
  };

  const getSectionBreadcrumb = (section: string) => {
    const breadcrumbs: { [key: string]: string[] } = {
      'dashboard': ['Início', 'Dashboard'],
      'raffles': ['Rifas', 'Minhas Rifas'],
      'new-raffle': ['Rifas', 'Nova Rifa'],
      'buyers': ['Vendas', 'Compradores'],
      'ranking': ['Vendas', 'Ranking'],
      'reports': ['Análise', 'Relatórios'],
    };
    return breadcrumbs[section] || ['Início', 'Dashboard'];
  };

  return (
    <Box
      bg={bgColor}
      borderBottom="1px"
      borderColor={borderColor}
      px={6}
      py={4}
      position="fixed"
      top={0}
      left={{ base: 0, lg: '280px' }}
      right={0}
      zIndex={999}
      h="70px"
    >
      <Flex justify="space-between" align="center" h="full">
        {/* Menu Mobile + Breadcrumb */}
        <HStack spacing={4}>
          <IconButton
            aria-label="Open menu"
            icon={<FiMenu />}
            variant="ghost"
            display={{ base: 'flex', lg: 'none' }}
            onClick={onMenuClick}
          />
          
          <Box>
            <Text fontSize="xl" fontWeight="bold" color={textColor}>
              {getSectionTitle(activeSection)}
            </Text>
            <Breadcrumb fontSize="sm" color={textColor} opacity={0.7}>
              {getSectionBreadcrumb(activeSection).map((item, index) => (
                <BreadcrumbItem key={index}>
                  <BreadcrumbLink>{item}</BreadcrumbLink>
                </BreadcrumbItem>
              ))}
            </Breadcrumb>
          </Box>
        </HStack>

        {/* Actions */}
        <HStack spacing={3}>
          {/* Notificações */}
          <Box position="relative">
            <IconButton
              aria-label="Notifications"
              icon={<FiBell />}
              variant="ghost"
              size="md"
            />
            <Badge
              position="absolute"
              top="-1"
              right="-1"
              colorScheme="red"
              borderRadius="full"
              fontSize="xs"
              minW="20px"
              h="20px"
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              3
            </Badge>
          </Box>

          {/* Toggle Color Mode */}
          <IconButton
            aria-label="Toggle color mode"
            icon={colorMode === 'light' ? <FiMoon /> : <FiSun />}
            variant="ghost"
            onClick={toggleColorMode}
          />

          {/* User Menu */}
          <Menu>
            <MenuButton>
              <HStack spacing={2} cursor="pointer">
                <Avatar size="sm" name="Admin" bg="blue.500" />
                
                <Box display={{ base: 'none', md: 'block' }}>
                  <Text fontSize="sm" fontWeight="medium" color={textColor}>
                    Admin
                  </Text>
                  <Text fontSize="xs" color={textColor} opacity={0.7}>
                    {user?.email || 'admin@rifa.com'}
                  </Text>
                </Box>
              </HStack>
            </MenuButton>
            <MenuList>
              <MenuItem icon={<FiUser />}>
                Meu Perfil
              </MenuItem>
              <MenuItem icon={<FiSettings />}>
                Configurações
              </MenuItem>
              <MenuDivider />
              <MenuItem icon={<FiLogOut />} onClick={onLogout}>
                Sair
              </MenuItem>
            </MenuList>
          </Menu>
        </HStack>
      </Flex>
    </Box>
  );
};

export default Header;
