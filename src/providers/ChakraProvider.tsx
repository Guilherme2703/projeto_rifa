import { ChakraProvider, ColorModeScript, extendTheme } from '@chakra-ui/react';
import { ReactNode } from 'react';

const config = {
  initialColorMode: 'light',
  useSystemColorMode: true,
};

const theme = extendTheme({
  config,
  styles: {
    global: (props: any) => ({
      body: {
        bg: props.colorMode === 'dark' ? 'gray.900' : 'gray.50',
        color: props.colorMode === 'dark' ? 'white' : 'gray.800',
      },
    }),
  },
  components: {
    Card: {
      baseStyle: (props: any) => ({
        container: {
          bg: props.colorMode === 'dark' 
            ? 'rgba(26, 32, 44, 0.8)' 
            : 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(10px)',
          border: '1px solid',
          borderColor: props.colorMode === 'dark' 
            ? 'rgba(255, 255, 255, 0.1)' 
            : 'rgba(0, 0, 0, 0.1)',
          borderRadius: 'xl',
          boxShadow: props.colorMode === 'dark'
            ? '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
            : '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        },
      }),
    },
    Button: {
      baseStyle: {
        borderRadius: 'lg',
        fontWeight: '600',
        transition: 'all 0.2s',
        _hover: {
          transform: 'translateY(-2px)',
          boxShadow: 'lg',
        },
      },
      variants: {
        solid: (props: any) => ({
          bg: props.colorScheme === 'blue' 
            ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            : undefined,
          _hover: {
            bg: props.colorScheme === 'blue'
              ? 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)'
              : undefined,
          },
        }),
      },
    },
  },
  colors: {
    brand: {
      50: '#f0f4ff',
      100: '#e6edff',
      200: '#d4e2ff',
      300: '#b8cfff',
      400: '#94b3ff',
      500: '#667eea',
      600: '#5a67d8',
      700: '#4c51bf',
      800: '#434190',
      900: '#3c366b',
    },
  },
});

interface Props {
  children: ReactNode;
}

export const CustomChakraProvider = ({ children }: Props) => {
  return (
    <>
      <ColorModeScript initialColorMode={theme.config.initialColorMode} />
      <ChakraProvider theme={theme}>
        {children}
      </ChakraProvider>
    </>
  );
};