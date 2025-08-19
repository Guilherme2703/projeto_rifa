import React from 'react';
import { ChakraProvider } from '@chakra-ui/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';

// Wrapper para testes com providers
export const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ChakraProvider>
      <BrowserRouter>
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </ChakraProvider>
  );
};

// Mock simplificado do Supabase para testes
export const mockSupabase = {
  auth: {
    getUser: () => Promise.resolve({ data: { user: null }, error: null }),
    getSession: () => Promise.resolve({ data: { session: null }, error: null }),
    signInWithPassword: () => Promise.resolve({ data: { user: null }, error: null }),
    signOut: () => Promise.resolve({ error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  },
  from: () => ({
    select: () => ({
      eq: () => ({
        single: () => Promise.resolve({ data: null, error: null }),
        order: () => Promise.resolve({ data: [], error: null }),
      }),
      order: () => Promise.resolve({ data: [], error: null }),
    }),
    insert: () => Promise.resolve({ data: null, error: null }),
    update: () => Promise.resolve({ data: null, error: null }),
    delete: () => Promise.resolve({ data: null, error: null }),
  }),
  rpc: () => Promise.resolve({ data: [], error: null }),
};

// Dados mock para testes
export const mockData = {
  user: {
    id: '123',
    email: 'admin@rifa.com',
    created_at: '2025-01-01T00:00:00Z',
  },
  admin: {
    id: '123',
    email: 'admin@rifa.com',
    role: 'admin',
  },
  raffles: [
    {
      id: '1',
      title: 'Rifa Teste 1',
      description: 'Descrição da rifa teste',
      ticket_price: 10,
      is_active: true,
      created_at: '2025-01-01T00:00:00Z',
      admin_id: '123',
    },
    {
      id: '2',
      title: 'Rifa Teste 2',
      description: 'Outra rifa teste',
      ticket_price: 20,
      is_active: false,
      created_at: '2025-01-02T00:00:00Z',
      admin_id: '123',
    },
  ],
  tickets: [
    {
      id: '1',
      user_id: '456',
      raffle_id: '1',
      quantity: 2,
      total_paid: 20,
      payment_status: 'paid',
      created_at: '2025-01-01T10:00:00Z',
      app_users: { id: '456', email: 'user@test.com' },
      raffles: { title: 'Rifa Teste 1' },
    },
    {
      id: '2',
      user_id: '789',
      raffle_id: '1',
      quantity: 1,
      total_paid: 10,
      payment_status: 'pending',
      created_at: '2025-01-01T11:00:00Z',
      app_users: { id: '789', email: 'user2@test.com' },
      raffles: { title: 'Rifa Teste 1' },
    },
  ],
};

// Utilitários para testes de UX
export const uxTestUtils = {
  // Simular clique com delay
  clickWithDelay: async (element: HTMLElement, delay = 100) => {
    await new Promise(resolve => setTimeout(resolve, delay));
    element.click();
  },

  // Simular digitação
  typeText: async (input: HTMLInputElement, text: string, delay = 50) => {
    input.focus();
    for (const char of text) {
      input.value += char;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  },

  // Verificar acessibilidade básica
  checkAccessibility: (element: HTMLElement) => {
    const issues: string[] = [];

    // Verificar se botões têm texto ou aria-label
    const buttons = element.querySelectorAll('button');
    buttons.forEach((button, index) => {
      if (!button.textContent?.trim() && !button.getAttribute('aria-label')) {
        issues.push(`Botão ${index + 1} sem texto ou aria-label`);
      }
    });

    // Verificar se inputs têm labels
    const inputs = element.querySelectorAll('input');
    inputs.forEach((input, index) => {
      const hasLabel = input.getAttribute('aria-label') || 
                      input.getAttribute('aria-labelledby') ||
                      element.querySelector(`label[for="${input.id}"]`);
      if (!hasLabel) {
        issues.push(`Input ${index + 1} sem label`);
      }
    });

    // Verificar contraste (simulado)
    const elementsWithText = element.querySelectorAll('*');
    elementsWithText.forEach((el, index) => {
      const styles = window.getComputedStyle(el);
      const color = styles.color;
      const backgroundColor = styles.backgroundColor;
      
      // Verificação básica de contraste (simulada)
      if (color === 'rgb(128, 128, 128)' && backgroundColor === 'rgb(255, 255, 255)') {
        issues.push(`Elemento ${index + 1} pode ter contraste insuficiente`);
      }
    });

    return issues;
  },

  // Verificar responsividade
  checkResponsiveness: (element: HTMLElement) => {
    const issues: string[] = [];
    const rect = element.getBoundingClientRect();

    // Verificar se o elemento se adapta a telas pequenas
    if (rect.width > 768 && !element.classList.contains('responsive')) {
      issues.push('Elemento pode não ser responsivo em telas pequenas');
    }

    // Verificar overflow horizontal
    if (element.scrollWidth > element.clientWidth) {
      issues.push('Elemento tem overflow horizontal');
    }

    return issues;
  },

  // Verificar performance (tempo de renderização)
  measureRenderTime: async (renderFn: () => void) => {
    const start = performance.now();
    renderFn();
    await new Promise(resolve => setTimeout(resolve, 0)); // Aguardar próximo tick
    const end = performance.now();
    return end - start;
  },
};

// Testes de integração automatizados
export const integrationTests = {
  // Teste de fluxo de login
  testLoginFlow: async (loginFn: (email: string, password: string) => Promise<void>) => {
    const results: { test: string; passed: boolean; error?: string }[] = [];

    try {
      // Teste 1: Login com credenciais válidas
      await loginFn('admin@rifa.com', 'password123');
      results.push({ test: 'Login com credenciais válidas', passed: true });
    } catch (error) {
      results.push({ 
        test: 'Login com credenciais válidas', 
        passed: false, 
        error: (error as Error).message 
      });
    }

    try {
      // Teste 2: Login com credenciais inválidas
      await loginFn('invalid@email.com', 'wrongpassword');
      results.push({ 
        test: 'Login com credenciais inválidas', 
        passed: false, 
        error: 'Deveria ter falhado' 
      });
    } catch (error) {
      results.push({ test: 'Login com credenciais inválidas', passed: true });
    }

    return results;
  },

  // Teste de CRUD de rifas
  testRaffleCRUD: async (raffleFunctions: {
    create: (data: any) => Promise<any>;
    read: () => Promise<any[]>;
    update: (id: string, data: any) => Promise<any>;
    delete: (id: string) => Promise<void>;
  }) => {
    const results: { test: string; passed: boolean; error?: string }[] = [];

    try {
      // Teste 1: Criar rifa
      const newRaffle = await raffleFunctions.create({
        title: 'Rifa Teste',
        description: 'Teste de criação',
        ticket_price: 15,
        is_active: true,
      });
      results.push({ test: 'Criar rifa', passed: !!newRaffle.id });

      // Teste 2: Ler rifas
      const raffles = await raffleFunctions.read();
      results.push({ test: 'Ler rifas', passed: Array.isArray(raffles) });

      // Teste 3: Atualizar rifa
      const updatedRaffle = await raffleFunctions.update(newRaffle.id, {
        title: 'Rifa Teste Atualizada',
      });
      results.push({ test: 'Atualizar rifa', passed: updatedRaffle.title === 'Rifa Teste Atualizada' });

      // Teste 4: Deletar rifa
      await raffleFunctions.delete(newRaffle.id);
      results.push({ test: 'Deletar rifa', passed: true });

    } catch (error) {
      results.push({ 
        test: 'CRUD de rifas', 
        passed: false, 
        error: (error as Error).message 
      });
    }

    return results;
  },

  // Teste de exportação de relatórios
  testReportExport: async (exportFunctions: {
    exportCSV: () => Promise<string>;
    exportPDF: () => Promise<void>;
    exportExcel: () => Promise<void>;
  }) => {
    const results: { test: string; passed: boolean; error?: string }[] = [];

    try {
      // Teste 1: Exportar CSV
      const csvData = await exportFunctions.exportCSV();
      results.push({ test: 'Exportar CSV', passed: typeof csvData === 'string' && csvData.length > 0 });
    } catch (error) {
      results.push({ 
        test: 'Exportar CSV', 
        passed: false, 
        error: (error as Error).message 
      });
    }

    try {
      // Teste 2: Exportar PDF
      await exportFunctions.exportPDF();
      results.push({ test: 'Exportar PDF', passed: true });
    } catch (error) {
      results.push({ 
        test: 'Exportar PDF', 
        passed: false, 
        error: (error as Error).message 
      });
    }

    try {
      // Teste 3: Exportar Excel
      await exportFunctions.exportExcel();
      results.push({ test: 'Exportar Excel', passed: true });
    } catch (error) {
      results.push({ 
        test: 'Exportar Excel', 
        passed: false, 
        error: (error as Error).message 
      });
    }

    return results;
  },
};

// Hook para executar testes de UX
export const useUXTesting = () => {
  const [testResults, setTestResults] = React.useState<any[]>([]);
  const [isRunning, setIsRunning] = React.useState(false);

  const runTests = async (tests: (() => Promise<any>)[]) => {
    setIsRunning(true);
    const results = [];

    for (const test of tests) {
      try {
        const result = await test();
        results.push(result);
      } catch (error) {
        results.push({ error: (error as Error).message });
      }
    }

    setTestResults(results);
    setIsRunning(false);
  };

  return {
    testResults,
    isRunning,
    runTests,
  };
};
