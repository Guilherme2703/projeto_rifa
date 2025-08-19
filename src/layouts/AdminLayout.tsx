import React, { useState } from 'react';
import {
  Box,
  useDisclosure,
  useColorModeValue,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from '../components/Sidebar';
import MobileSidebar from '../components/MobileSidebar';
import Header from '../components/Header';

interface AdminLayoutProps {
  children: React.ReactNode;
  activeSection: string;
  onSectionChange: (section: string) => void;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ 
  children, 
  activeSection, 
  onSectionChange 
}) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  
  const bgColor = useColorModeValue('gray.50', 'gray.900');

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  return (
    <Box minH="100vh" bg={bgColor}>
      {/* Sidebar Desktop */}
      <Sidebar
        activeSection={activeSection}
        onSectionChange={onSectionChange}
        onLogout={handleLogout}
      />

      {/* Sidebar Mobile */}
      <MobileSidebar
        isOpen={isOpen}
        onClose={onClose}
        activeSection={activeSection}
        onSectionChange={onSectionChange}
        onLogout={handleLogout}
      />

      {/* Header */}
      <Header
        onMenuClick={onOpen}
        activeSection={activeSection}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <Box
        ml={{ base: 0, lg: '280px' }}
        pt="70px"
        minH="calc(100vh - 70px)"
      >
        <Box p={6}>
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default AdminLayout;
