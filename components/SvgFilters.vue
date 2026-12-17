<template>
  <svg class="svg-defs" aria-hidden="true" focusable="false">
    <defs>
      <filter id="fx-distort-sm" x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" result="t1" />
        <feDisplacementMap in="SourceGraphic" in2="t1" scale="0.7" xChannelSelector="R" yChannelSelector="G" result="d1" />
        <feGaussianBlur in="d1" stdDeviation="0.22" result="b1" />
        <feColorMatrix in="b1" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 5 -2.2" result="r1" />
        <feComposite in="SourceGraphic" in2="r1" operator="over" result="c1" />
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="8" result="t2" />
        <feDisplacementMap in="c1" in2="t2" scale="0.5" xChannelSelector="R" yChannelSelector="G" />
      </filter>

      <filter id="fx-distort-md" x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5" result="t1" />
        <feDisplacementMap in="SourceGraphic" in2="t1" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="d1" />
        <feGaussianBlur in="d1" stdDeviation="0.45" result="b1" />
        <feColorMatrix in="b1" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 5 -2.2" result="r1" />
        <feComposite in="SourceGraphic" in2="r1" operator="atop" result="c1" />
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="11" result="t2" />
        <feDisplacementMap in="c1" in2="t2" scale="1.1" xChannelSelector="R" yChannelSelector="G" />
      </filter>

      <filter id="fx-distort-lg" x="-6%" y="-6%" width="112%" height="112%">
        <feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="2" seed="2" result="t1" />
        <feDisplacementMap in="SourceGraphic" in2="t1" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d1" />
        <feGaussianBlur in="d1" stdDeviation="1.6" result="b1" />
        <feColorMatrix in="b1" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 5 -2.2" result="r1" />
        <feComposite in="SourceGraphic" in2="r1" operator="atop" result="c1" />
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="t2" />
        <feDisplacementMap in="c1" in2="t2" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
</template>
