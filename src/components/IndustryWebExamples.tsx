import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import { ChevronDown, Maximize2 } from 'lucide-react';
import {
  ExpandableScreen,
  ExpandableScreenContent,
  ExpandableScreenTrigger,
  useExpandableScreen,
} from './ui/expandable-screen';
import { INDUSTRY_EXAMPLES, type IndustryExample } from '../lib/industry-examples';

type LinkHandler = (event: MouseEvent<HTMLAnchorElement>) => void;

function ExampleVisual({ example }: { example: IndustryExample }) {
  const image = `/visuals/rubros/${example.id}`;
  const { alt, height, position } = example.visual;
  return (
    <figure className="industry-visual" data-real={example.realCase ? '' : undefined} data-industry={example.id}>
      <picture>
        {example.realCase && (
          <source media="(max-width: 600px)" srcSet={`${image}-movil.webp`} width={780} height={580} />
        )}
        <img
          src={`${image}-640.webp`}
          srcSet={`${image}-640.webp 640w, ${image}-1280.webp 1280w`}
          sizes="(min-width: 1040px) 960px, 92vw"
          width={1280}
          height={height}
          alt={alt}
          style={{ '--industry-visual-position': position } as CSSProperties}
          decoding="async"
        />
      </picture>
      {example.id === 'turismo' && (
        <span className="industry-demo-plate" aria-hidden="true">
          <span>ARGENTINA</span>
          <strong>DEMO 00</strong>
        </span>
      )}
      {example.realCase ? (
        <figcaption className="industry-visual-credit mono">Captura real de Impasto</figcaption>
      ) : (
        <figcaption className="industry-visual-overlay on-petrol">
          <span className="mono">Demo conceptual · {example.visual.generated ? 'Imagen generada' : 'Foto de stock'}</span>
          <strong aria-hidden="true">{example.demoTitle}</strong>
          <dl aria-hidden="true">{example.rows.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>
        </figcaption>
      )}
    </figure>
  );
}

function ExampleBody({
  example,
  idPrefix,
  onLinkClick,
}: {
  example: IndustryExample;
  idPrefix: string;
  onLinkClick?: LinkHandler;
}) {
  const demoId = `${idPrefix}demo-${example.id}`;
  return (
    <div className="industry-example">
      <div className="industry-copy">
        <p className="industry-badge mono">
          {example.realCase ? (
            <span className="industry-badge-real">Caso real</span>
          ) : (
            <span>Ejemplo conceptual</span>
          )}
        </p>
        <p>{example.problem}</p>
        <p>{example.build}</p>
        <p><strong>{example.change}</strong></p>
        {example.realCase && (
          <p>
            {example.realCase.text}{' '}
            <a className="link" href={example.realCase.href} target="_blank" rel="noopener noreferrer">
              {example.realCase.linkText}
            </a>
            : integré el menú, el carrito y un asistente que pide la zona y la dirección para el delivery.
          </p>
        )}
        <p><a className="link" href={example.link.href} onClick={onLinkClick}>{example.link.text}</a></p>
      </div>
      <figure className="industry-demo on-petrol" aria-labelledby={demoId}>
        <figcaption className="mono">Demo conceptual</figcaption>
        <h4 id={demoId} className="h3">{example.demoTitle}</h4>
        <dl>
          {example.rows.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <p className="industry-demo-action"><strong>{example.action}</strong></p>
      </figure>
    </div>
  );
}

function ExampleRow({ example }: { example: IndustryExample }) {
  const { expand, collapse } = useExpandableScreen();
  // Antes de hidratar (o sin JS) manda <details>; después, el resumen abre la pantalla.
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => setEnhanced(true), []);
  const titleId = `industry-screen-${example.id}-title`;

  // Un enlace dentro de la pantalla cierra la pantalla antes de llevar a su destino.
  const handleLink: LinkHandler = (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.currentTarget;
    const samePage = link.origin === location.origin && link.pathname === location.pathname && link.hash;
    collapse({ restoreFocus: false });
    if (!samePage) return; // Otra página: navega normal.
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) return;
    event.preventDefault();
    // Espera a que se libere el bloqueo de scroll y se desmonte la pantalla.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      target.scrollIntoView({ block: 'start' });
      // Si imágenes diferidas cambian el alto durante el scroll suave, corrige al terminar.
      const settle = () => {
        const top = target.getBoundingClientRect().top;
        const margin = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)
          + (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
        if (Math.abs(top - margin) > 4) target.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });
      };
      // scrollend no llega si el scroll suave no arranca; el temporizador lo cubre igual.
      let settled = false;
      const settleOnce = () => {
        if (settled) return;
        settled = true;
        settle();
      };
      window.addEventListener('scrollend', settleOnce, { once: true });
      setTimeout(settleOnce, 1200);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }));
  };

  return (
    <>
      <ExpandableScreenTrigger clickable={false} className="industry-tab-wrap">
        <details className="industry-tab" data-enhanced={enhanced ? '' : undefined}>
          <summary
            aria-haspopup={enhanced ? 'dialog' : undefined}
            onClick={(event) => {
              if (!enhanced) return;
              event.preventDefault();
              expand(event.currentTarget);
            }}
          >
            <h3 className="industry-tab-label">
              <strong>{example.title}</strong>
              <span>{example.preview}</span>
            </h3>
            <ChevronDown className="industry-chevron" size={20} aria-hidden="true" />
            <Maximize2 className="industry-expand" size={18} aria-hidden="true" />
          </summary>
          <ExampleBody example={example} idPrefix="" />
        </details>
      </ExpandableScreenTrigger>
      <ExpandableScreenContent labelledBy={titleId}>
        <div className="industry-screen-body">
          <h3 id={titleId} className="h3 industry-screen-title">{example.title}</h3>
          <ExampleVisual example={example} />
          <ExampleBody example={example} idPrefix="screen-" onLinkClick={handleLink} />
        </div>
      </ExpandableScreenContent>
    </>
  );
}

export default function IndustryWebExamples() {
  return (
    <div className="industry-list">
      {INDUSTRY_EXAMPLES.map((example) => (
        <ExpandableScreen key={example.id} layoutId={`industry-${example.id}`}>
          <ExampleRow example={example} />
        </ExpandableScreen>
      ))}
    </div>
  );
}
