// Common reusable styles for XUBOOST
export const gradients = {
  primary: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  success: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
  error: 'linear-gradient(135deg, #ee0979 0%, #ff6a00 100%)',
  warning: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  info: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  purple: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  pink: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  blue: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  orange: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  green: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
};

export const cardStyles = {
  gradient: (gradient = gradients.primary) => ({
    background: gradient,
    color: 'white',
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 4,
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'radial-gradient(circle at top right, rgba(255,255,255,0.15) 0%, transparent 70%)',
    },
    '&:hover': {
      transform: 'translateY(-8px) scale(1.02)',
      boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.3)',
    },
  }),
  
  glass: {
    background: 'rgba(255, 255, 255, 0.85)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
    borderRadius: 4,
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      transform: 'translateY(-4px)',
      boxShadow: '0 16px 48px rgba(0, 0, 0, 0.15)',
    },
  },
  
  elevated: {
    borderRadius: 4,
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    border: '1px solid rgba(0, 0, 0, 0.08)',
    '&:hover': {
      transform: 'translateY(-6px)',
      boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.2)',
      borderColor: 'primary.main',
    },
  },
};

export const buttonStyles = {
  gradient: (gradient = gradients.primary) => ({
    background: gradient,
    color: 'white',
    fontWeight: 600,
    px: 4,
    py: 1.5,
    borderRadius: 3,
    textTransform: 'none',
    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      transform: 'translateY(-2px)',
      boxShadow: '0 8px 25px rgba(102, 126, 234, 0.5)',
    },
    '&:active': {
      transform: 'translateY(0)',
    },
  }),
  
  outlined: {
    borderWidth: 2,
    fontWeight: 600,
    textTransform: 'none',
    transition: 'all 0.3s ease',
    '&:hover': {
      borderWidth: 2,
      transform: 'translateY(-2px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
  
  icon: {
    transition: 'all 0.3s ease',
    '&:hover': {
      transform: 'scale(1.1) rotate(5deg)',
      backgroundColor: 'action.hover',
    },
  },
};

export const chipStyles = {
  gradient: (gradient = gradients.primary) => ({
    background: gradient,
    color: 'white',
    fontWeight: 600,
    transition: 'all 0.2s ease',
    '&:hover': {
      transform: 'scale(1.08)',
    },
  }),
  
  outlined: {
    fontWeight: 600,
    borderWidth: 2,
    transition: 'all 0.2s ease',
    '&:hover': {
      transform: 'scale(1.05)',
      borderWidth: 2,
    },
  },
};

export const tableStyles = {
  row: {
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: 'rgba(102, 126, 234, 0.08)',
      transform: 'scale(1.01)',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
    },
    cursor: 'pointer',
  },
  
  header: {
    backgroundColor: 'rgba(102, 126, 234, 0.05)',
    fontWeight: 700,
    fontSize: '0.95rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
};

export const animationStyles = {
  fadeIn: {
    animation: 'fadeIn 0.5s ease-out',
    '@keyframes fadeIn': {
      from: { opacity: 0, transform: 'translateY(20px)' },
      to: { opacity: 1, transform: 'translateY(0)' },
    },
  },
  
  slideIn: {
    animation: 'slideIn 0.5s ease-out',
    '@keyframes slideIn': {
      from: { opacity: 0, transform: 'translateX(-30px)' },
      to: { opacity: 1, transform: 'translateX(0)' },
    },
  },
  
  scaleIn: {
    animation: 'scaleIn 0.3s ease-out',
    '@keyframes scaleIn': {
      from: { opacity: 0, transform: 'scale(0.9)' },
      to: { opacity: 1, transform: 'scale(1)' },
    },
  },
  
  pulse: {
    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
    '@keyframes pulse': {
      '0%, 100%': { opacity: 1 },
      '50%': { opacity: 0.7 },
    },
  },
};

export const iconStyles = {
  floating: {
    animation: 'float 3s ease-in-out infinite',
    '@keyframes float': {
      '0%, 100%': { transform: 'translateY(0px)' },
      '50%': { transform: 'translateY(-10px)' },
    },
  },
  
  rotate: {
    transition: 'transform 0.3s ease',
    '&:hover': {
      transform: 'rotate(360deg)',
    },
  },
  
  bounce: {
    animation: 'bounce 1s ease infinite',
    '@keyframes bounce': {
      '0%, 100%': { transform: 'translateY(0)' },
      '50%': { transform: 'translateY(-10px)' },
    },
  },
};

export const textStyles = {
  gradient: (gradient = gradients.primary) => ({
    background: gradient,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    fontWeight: 700,
  }),
  
  glow: {
    textShadow: '0 0 10px rgba(102, 126, 234, 0.5), 0 0 20px rgba(102, 126, 234, 0.3)',
  },
};

export const containerStyles = {
  page: {
    animation: 'fadeIn 0.5s ease-out',
    '@keyframes fadeIn': {
      from: { opacity: 0, transform: 'translateY(20px)' },
      to: { opacity: 1, transform: 'translateY(0)' },
    },
  },
  
  section: {
    mb: 4,
    animation: 'slideIn 0.5s ease-out',
    '@keyframes slideIn': {
      from: { opacity: 0, transform: 'translateX(-20px)' },
      to: { opacity: 1, transform: 'translateX(0)' },
    },
  },
};

