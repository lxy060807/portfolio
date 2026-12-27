// The early linker and the final scene must use identical shader strings.
const fragmentShader='varying vec3 pigment; void main(){gl_FragColor=vec4(pigment,1.);}';
export const stoneShader={fragmentShader,vertexShader:`
    uniform vec3 tint,sun;
    uniform float night,snow;
    varying vec3 pigment;
    void main(){
      vec3 rgb=tint;
      #ifdef USE_COLOR
        rgb*=color;
      #endif
      vec3 n=normalize(mat3(modelMatrix)*normal);
      float light=.69+.38*max(0.,dot(n,sun))+.09*n.y;
      vec3 day=pow(rgb,vec3(.4545))*light;
      day=mix(day,vec3(.9,.93,.96),max(0.,n.y)*.84*snow);
      vec3 lantern=vec3(1.,.64,.28)*step(.45,rgb.r)*max(.0,1.-n.y);
      pigment=mix(day,day*.30+lantern*.55,night);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`};

export const landmarkShader={fragmentShader,vertexShader:`
  attribute float landmarkGlow;
  varying vec3 pigment;
  uniform float night;
  void main(){
    pigment=mix(color,color*.28+vec3(1.,.71,.34)*landmarkGlow,night);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`};
