import { useState, useEffect } from 'react';
import { useToast } from '@chakra-ui/react';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '../contexts/AuthContext';

// Types
interface UseQueryOptions {
  enabled?: boolean;
  refetchOnMount?: boolean;
  onSuccess?: (data: any) => void;
  onError?: (error: any) => void;
}

interface UseMutationOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: any) => void;
  onSettled?: () => void;
}

// Hook para queries do Supabase
export const useSupabaseQuery = (
  queryKey: string,
  queryFn: () => Promise<any>,
  options: UseQueryOptions = {}
) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const toast = useToast();
  const { enabled = true, refetchOnMount = true, onSuccess, onError } = options;

  const refetch = async () => {
    if (!enabled) return;
    
    try {
      setLoading(true);
      setError(null);
      const result = await queryFn();
      setData(result);
      onSuccess?.(result);
    } catch (err: any) {
      setError(err);
      onError?.(err);
      toast({
        title: 'Erro ao carregar dados',
        description: err.message || 'Erro desconhecido',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (enabled && refetchOnMount) {
      refetch();
    }
  }, [enabled, refetchOnMount, queryKey]);

  return {
    data,
    loading,
    error,
    refetch,
    isSuccess: !loading && !error && data !== null,
    isError: !loading && error !== null,
  };
};

// Hook para mutations do Supabase
export const useSupabaseMutation = (
  mutationFn: (variables: any) => Promise<any>,
  options: UseMutationOptions = {}
) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);
  const toast = useToast();
  const { onSuccess, onError, onSettled } = options;

  const mutate = async (variables: any) => {
    try {
      setLoading(true);
      setError(null);
      const result = await mutationFn(variables);
      onSuccess?.(result);
      return result;
    } catch (err: any) {
      setError(err);
      onError?.(err);
      toast({
        title: 'Erro na operação',
        description: err.message || 'Erro desconhecido',
        status: 'error',
        duration: 3000,
      });
      throw err;
    } finally {
      setLoading(false);
      onSettled?.();
    }
  };

  return {
    mutate,
    loading,
    error,
    isLoading: loading,
    isError: error !== null,
  };
};

// Hooks específicos para entidades

// Hook para rifas
export const useRaffles = (options?: UseQueryOptions) => {
  return useSupabaseQuery(
    'raffles',
    async () => {
      const { data, error } = await supabase
        .from('raffles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    options
  );
};

// Hook para tickets via RPC
export const useTickets = (options?: UseQueryOptions) => {
  const { user } = useAuth();
  
  return useSupabaseQuery(
    'tickets',
    async () => {
      if (!user) throw new Error('Usuário não autenticado');
      
      const { data, error } = await supabase.rpc('get_tickets_for_admin');
      
      if (error) throw error;
      
      // Transformar dados da RPC para formato esperado
      return (data || []).map((ticket: any) => ({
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
    },
    { enabled: !!user, ...options }
  );
};

// Hook para prêmios
export const usePrizes = (options?: UseQueryOptions) => {
  return useSupabaseQuery(
    'prizes',
    async () => {
      const { data, error } = await supabase
        .from('prizes')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    options
  );
};

// Mutations

// Mutation para criar rifa
export const useCreateRaffle = (options?: UseMutationOptions) => {
  const { user } = useAuth();
  
  return useSupabaseMutation(
    async (raffleData: any) => {
      if (!user) throw new Error('Usuário não autenticado');
      
      const { data, error } = await supabase
        .from('raffles')
        .insert([{ ...raffleData, admin_id: user.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    options
  );
};

// Mutation para atualizar rifa
export const useUpdateRaffle = (options?: UseMutationOptions) => {
  return useSupabaseMutation(
    async ({ id, ...raffleData }: any) => {
      const { data, error } = await supabase
        .from('raffles')
        .update(raffleData)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    options
  );
};

// Mutation para deletar rifa
export const useDeleteRaffle = (options?: UseMutationOptions) => {
  return useSupabaseMutation(
    async (id: string) => {
      const { error } = await supabase
        .from('raffles')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { id };
    },
    options
  );
};

// Hook para estatísticas
export const useStats = (raffles: any[] = [], tickets: any[] = []) => {
  const [stats, setStats] = useState({
    totalRaffles: 0,
    activeRaffles: 0,
    totalTickets: 0,
    totalRevenue: 0,
  });

  useEffect(() => {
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
  }, [raffles, tickets]);

  return stats;
};

// Hook para validação de admin
export const useAdminValidation = () => {
  const { user, isAdmin } = useAuth();
  const [isValidating, setIsValidating] = useState(true);
  const [isValidAdmin, setIsValidAdmin] = useState(false);

  useEffect(() => {
    const validateAdmin = async () => {
      if (!user) {
        setIsValidAdmin(false);
        setIsValidating(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('admins')
          .select('id')
          .eq('email', user.email)
          .single();

        setIsValidAdmin(!error && !!data);
      } catch (error) {
        setIsValidAdmin(false);
      } finally {
        setIsValidating(false);
      }
    };

    validateAdmin();
  }, [user]);

  return {
    isValidating,
    isValidAdmin: isValidAdmin && isAdmin,
    user,
  };
};
