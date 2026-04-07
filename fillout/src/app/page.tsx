import Flipbook from '@/components/Flipbook';

export default function Home() {
  return (
    <main style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      flexDirection: 'column',
      gap: '20px'
    }}>
      <Flipbook />
      <p style={{ 
        color: 'rgba(255,255,255,0.3)', 
        fontSize: '0.75rem', 
        textAlign: 'center',
        fontFamily: 'Georgia, serif'
      }}>
        Fillout &mdash; AI-Powered Expert Onboarding Flipbook
      </p>
    </main>
  );
}
