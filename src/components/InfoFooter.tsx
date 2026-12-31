/** Pie de página: emergencias, guía corta y aclaración de que la página la sostienen voluntarios. */
const NUMBERS: { name: string; tel: string; note?: string }[] = [
  { name: 'Emergencias', tel: '911' },
  { name: 'Bomberos', tel: '100' },
  { name: 'Defensa Civil', tel: '103' },
  { name: 'Prefectura Naval', tel: '106' },
  { name: 'Emergencias médicas', tel: '107' },
];

export function InfoFooter() {
  return (
    <footer class="info">
      <section aria-labelledby="emerg-title">
        <h2 id="emerg-title">Números de emergencia</h2>
        <p>
          Si hay una emergencia (fuego, inundación, peligro para personas o animales), <strong>llamá primero a estos números</strong>.
          Son los mismos en Resistencia, Fontana, Barranqueras y Corrientes capital: en las cuatro ciudades se atiende por la misma línea nacional.
        </p>
        <ul class="numbers">
          {NUMBERS.map((n) => (
            <li>
              <a href={`tel:${n.tel}`}>
                <span>{n.name}</span>
                <b>{n.tel}</b>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-title">
        <h2 id="how-title">Cómo funciona</h2>
        <ul class="guide">
          <li>Tocá «Publicar aviso» para pedir ayuda, ofrecerla o marcar un animal solo. No hace falta crear cuenta.</li>
          <li>Con «Quiero ayudar» escribís por WhatsApp a quien publicó.</li>
          <li><strong>Si el aviso ya se resolvió, tocá «Ya se resolvió»</strong> en la tarjeta: sale de la lista y del mapa.</li>
        </ul>
      </section>

      <p class="volunteers">
        Patitas en Red la hicimos Juan y Armando, dos jóvenes chaqueños que quisimos aportar nuestro conocimiento a la comunidad. La mantenemos como voluntarios, sin ninguna entidad detrás, y nadie la está mirando todo el día. Para algo urgente, llamá a los números de arriba.
      </p>
    </footer>
  );
}
