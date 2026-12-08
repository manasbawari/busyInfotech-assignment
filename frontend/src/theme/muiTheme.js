import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1F2326', // Ink
      light: '#353B40',
      dark: '#111315',
      contrastText: '#EFE8DD',
    },
    secondary: {
      main: '#5F6B4E', // Olive
      light: '#788565',
      dark: '#48523B',
      contrastText: '#FAF8F4',
    },
    background: {
      default: '#FAF8F4', // Light background
      paper: '#EFE8DD',   // Limestone color-filled cards
    },
    text: {
      primary: '#1F2326',
      secondary: '#545B61',
    },
    divider: '#D5CBBD',
    error: {
      main: '#DC2626',    // Standard red for critical actions
      dark: '#B91C1C',
      contrastText: '#FFFFFF',
    },
    warning: {
      main: '#B08D57',    // Brass
      contrastText: '#1F2326',
    },
    success: {
      main: '#5F6B4E',    // Olive
      contrastText: '#FAF8F4',
    },
  },
  typography: {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    htmlFontSize: 16,
    h1: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.25 },
    h2: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.3 },
    h3: { fontSize: '0.95rem', fontWeight: 600, lineHeight: 1.35 },
    body1: { fontSize: '0.875rem', fontWeight: 400 },
    body2: { fontSize: '0.875rem', fontWeight: 400 },
    caption: { fontSize: '0.75rem', fontWeight: 500 },
    button: {
      fontSize: '0.875rem',
      fontWeight: 600,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: '#EFE8DD',
          border: '1px solid rgba(31, 35, 38, 0.1)',
          borderRadius: '0.5rem',
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: '#EFE8DD',
          border: '1px solid rgba(31, 35, 38, 0.1)',
          borderRadius: '0.5rem',
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: '#FAF8F4',
          border: '1px solid rgba(31, 35, 38, 0.12)',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: '2.5rem',
          borderRadius: '0.45rem',
          padding: '0.45rem 1rem',
          '@media (max-width:767.95px)': {
            minHeight: '2.75rem',
          },
        },
        outlined: {
          borderColor: 'rgba(31, 35, 38, 0.18)',
          backgroundColor: '#FAF8F4',
          color: '#1F2326',
          '&:hover': {
            backgroundColor: '#E5DCCB',
            borderColor: 'rgba(31, 35, 38, 0.35)',
          },
        },
        outlinedError: {
          borderColor: 'rgba(220, 38, 38, 0.35)',
          backgroundColor: '#FEF2F2',
          color: '#DC2626',
          '&:hover': {
            backgroundColor: '#FEE2E2',
            borderColor: 'rgba(185, 28, 28, 0.6)',
          },
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontSize: '0.875rem',
          borderBottom: '1px solid rgba(31, 35, 38, 0.08)',
          padding: '0.75rem 0.875rem',
        },
        head: {
          fontWeight: 600,
          backgroundColor: '#EFE8DD',
          color: '#1F2326',
          borderBottom: '1px solid rgba(31, 35, 38, 0.14)',
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: {
          fontSize: '0.875rem',
          backgroundColor: '#FFFFFF',
          '@media (max-width:767.95px)': {
            minHeight: '2.75rem',
          },
        },
      },
    },
  },
});
