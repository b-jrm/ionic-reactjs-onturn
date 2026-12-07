// src/components/SideLayout.tsx
import { useIonRouter, IonContent, IonButton, IonIcon } from '@ionic/react';
import { arrowUpOutline } from 'ionicons/icons';
import type { ReactNode } from 'react';
import { useState, useEffect, useRef } from 'react';

import { useAuth } from '../auth/useAuth';
import { ScrollService } from '../utils/ScrollService';

export interface NavItem {
  label: string;
  to: string;
}

interface Props {
  items: NavItem[];
  activePath: string;
  user: { name: string; role: string };
  /** Tarjeta de usuario arriba del menú (estilo panel de operador) */
  userOnTop?: boolean;
  children: ReactNode;
}

const SideLayout: React.FC<Props> = ({ items, activePath, user, userOnTop, children }) => {

  const history = useIonRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const sideRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLIonContentElement>(null);

  const handleScroll = (event: CustomEvent) => {
    const scrollTop = event.detail.scrollTop;
    setShowScrollTop(scrollTop > 300);
  };

  useEffect(() => {

      const handleClickOutside = (event: PointerEvent) => {
          // console.log("sideRef.current", sideRef.current);
          // console.log("event.target", event.target);
          // console.log("sideRef.current.contains(event.target as Node)", sideRef.current?.contains(event.target as Node));
          if (
              sideRef.current?.contains(event.target as Node) === false
          ) {
              setMenuOpen(false);
          }else{
            contentRef.current?.scrollToTop(400);
          }
      };

      document.addEventListener('pointerdown', handleClickOutside);
      ScrollService.setContent(contentRef.current);

      return () => {
          document.removeEventListener('pointerdown', handleClickOutside);
          ScrollService.setContent(null);
      };

  }, []);

  const { logout } = useAuth();

  const handleLogout = async (): Promise<void> => {
      await logout();
      history.push('/login', 'root', 'replace');
  };

  const userCard = (
    <div className="on-user">
      <strong>{user.name}</strong>
      <span>{user.role}</span>
    </div>
  );

  return (
    <div className="on-shell">
      <aside className={`on-side ${menuOpen ? '' : 'on-side--hide'}`} ref={sideRef}>

        <div className="on-side-top">
            <button
            className="on-side-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>

        <div className="on-side__brand">Onturn</div>
        {userOnTop && userCard}
        <nav className="on-side__nav" style={userOnTop ? { marginTop: 12 } : undefined}>
          {items.map((item) => (
            <button
              key={item.to}
              className={`on-nav ${activePath === item.to ? 'on-nav--active' : ''}`}
              onClick={() => history.push(item.to)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="on-side__spacer" />
        {!userOnTop && userCard}
        <button className="on-side__logout" onClick={(e) => {
            e.currentTarget.blur(); // Quitar el foco del botón
            handleLogout();
          }
        }>
          Cerrar sesión
        </button>
      </aside>
      <IonContent className="on-main-layout" ref={contentRef} scrollEvents={true} onIonScroll={handleScroll}>
        {children}
      </IonContent>
      {showScrollTop && (
        <IonButton  className="on-button-top" onClick={() => ScrollService.scrollTop()}>
          <IonIcon icon={arrowUpOutline} />
        </IonButton>
      )}
      
    </div>
  );
};

export default SideLayout;
