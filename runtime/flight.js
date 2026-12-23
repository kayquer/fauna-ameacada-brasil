import {BackSide,Mesh,ShaderMaterial,SphereGeometry} from 'three'

export function overWater(type){
  return ['costa','mar','rio'].includes(type)
}

// Só as aves em pose de voo usam o deslocamento. Insetos têm o mesmo clipe.
export function flyingBird(entry){
  return entry.categoria==='aves' && entry.action==='Bater asas'
}

export function flightHeight(entry,habitat,comparing=false){
  if(comparing || !flyingBird(entry)) return 0
  if(!habitat) return .85
  if(['amazonia','mata'].includes(habitat)) return 5.7
  return overWater(habitat) ? 2.4 : 3.8
}

// A câmera acompanha o avanço longitudinal. Pequenas curvas, arfagem e
// variações de altitude acontecem em torno do centro do enquadramento.
export function glide(model,height,t){
  const bank=.22*Math.cos(.61*t)+.045*Math.sin(1.33*t)
  const climb=.042*Math.sin(.88*t)+.014*Math.sin(1.76*t)
  model.position.set(.036*Math.sin(.61*t),height+climb,.021*Math.sin(.92*t))
  model.rotation.set(.055*Math.cos(.88*t),-.105*Math.sin(.61*t),bank,'YXZ')
}

// Os raios que apontam para baixo encontram a água em y=0. Projetar o
// horizonte no domo evita revelar as bordas do diorama ao girar a câmera.
export function seascape(type,seed,uniforms){
  const material=new ShaderMaterial({
    side:BackSide,depthWrite:false,
    uniforms:{...uniforms,travel:{value:0},seed:{value:seed%997},coast:{value:type!=='mar'}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform float seed,clock,travel,flow,storm;
      uniform bool coast;
      uniform vec3 deep,shallow;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
      }
      float billows(vec2 p){
        return .52*noise(p)+.29*noise(p*2.17)+.14*noise(p*4.53)+.05*noise(p*9.2);
      }
      void main(){
        vec3 v=normalize(ray);
        float light=pow(max(dot(v,normalize(vec3(-.38,.24,-.89))),0.),9.);
        vec3 horizon=mix(vec3(.69,.85,.91),vec3(.37,.48,.56),storm);
        vec3 sky=mix(horizon,vec3(.048,.32,.77),smoothstep(-.08,.31,v.y));
        sky+=vec3(.23,.17,.09)*light;
        if(v.y>0.){
          vec2 p=v.xz/(.18+v.y)+seed;
          p+=vec2(flow*clock*.033,-travel*.015);
          float cloud=smoothstep(.51-.24*storm,.70,billows(2.2*p));
          sky=mix(sky,vec3(.99,.98,.94)-.46*storm,cloud*smoothstep(.0,.09,v.y));
        }
        vec3 color=sky;
        if(v.y<0.){
          float distanceToSea=cameraPosition.y/max(.001,-v.y);
          vec2 p=cameraPosition.xz+distanceToSea*v.xz;
          p.y-=travel*1.35;
          float t=clock*(.23+flow);
          float crest=noise(p*vec2(.54,3.8)+vec2(.22*t,t));
          float ripple=noise(p*vec2(2.5,19.)+vec2(t,1.7*t));
          float shelf=billows(p*.102+seed);
          vec3 sea=mix(deep*.74,shallow,.52*shelf+.19*crest);
          sea+=vec3(.49,.74,.8)*smoothstep(.73,.98,.72*crest+.28*ripple);
          sea+=vec3(.79,.91,1.)*smoothstep(.71,.92,ripple)*(.09+light);
          sea*=1.-.37*storm;
          float clarity=smoothstep(.04,.93,exp(-distanceToSea*.023));
          color=mix(horizon,sea,clarity);
        }
        if(coast && abs(v.y)<.16){
          // Promontórios distantes com paralaxe mais lenta que a água.
          float u=v.x+v.z*.23;
          float headland=smoothstep(.63,1.02,u);
          float h=headland*(.032+.119*billows(vec2(u*12.+travel*.018,seed)));
          if(h>.003 && v.y<h && v.y>-.002*headland){
            color=mix(horizon,vec3(.105,.245,.28),.34+.38*headland);
            color+=.08*smoothstep(.84,1.,v.y/h);
          }
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new Mesh(new SphereGeometry(16,32,16),material)
  mesh.name='horizonte'
  mesh.renderOrder=-2
  return mesh
}
