/* =============================
   filesystem.js
  Virtual filesystem for profile content
   ============================= */

/*
  ES: Estructura virtual: dirs (type 'dir') con children; archivos multilenguaje (type 'file').
    El nodo interno 'content' no se expone al usuario, solo sirve para el render.
  EN: Virtual structure: dirs (type 'dir') with children; multilingual files (type 'file').
    Internal 'content' nodes are not exposed to the user, only used for rendering.
*/

/**
 * @typedef {Object} FileNode
 * @property {"file"} type
 * @property {string} name
 * @property {Record<string, string>} content
 */

/**
 * @typedef {Object} DirNode
 * @property {"dir"} type
 * @property {string} name
 * @property {Record<string, DirNode|FileNode>} children
 */

const fileSystem = {
  type: "dir",
  name: "/",
  children: {
    profile: {
      type: "dir",
      name: "profile",
      children: {
        content: {
          type: "file",
          name: "content",
          content: {
            es: `Profesional con trayectoria en España y México, vinculado a entornos comerciales, deportivos, políticos y, especialmente, administrativos. Mi experiencia combina gestión pública y privada, coordinación de equipos, tecnología e innovación.\n\nHe dirigido la gestión de fondos y subsidios federales vinculados a seguridad pública, participado en proyectos de software y supervisado el desarrollo técnico de obras.\n\nComo Coordinador de TI administré un entorno de más de 200 usuarios y 90 dispositivos, impulsando Microsoft 365, migraciones desde Google Workspace y mejoras de infraestructura y seguridad. Actualmente trabajo en Prosegur dentro de las operaciones iSOC–FireSOC, con sistemas PCI y monitorización de eventos.\n\nMe interesa comprender cómo funcionan las organizaciones, detectar oportunidades de mejora y utilizar la tecnología para resolver problemas y optimizar procesos.\n\n[es.linkedin.com/in/hermesrm](https://es.linkedin.com/in/hermesrm)\n[github.com/hermesrm](https://github.com/hermesrm)`,
            en: `Professional with experience in Spain and Mexico across commercial, administrative, political and sporting environments. My career combines public and private sector management, team coordination, technology and innovation.\n\nI have managed federal funds and subsidies related to public safety, participated in software projects and provided technical oversight for infrastructure works.\n\nAs an IT Coordinator, I managed an environment of more than 200 users and 90 devices, leading Microsoft 365 adoption, migrations from Google Workspace and improvements to infrastructure and security. I currently work for Prosegur within iSOC–FireSOC security operations, using PCI systems and event monitoring.\n\nI am particularly interested in understanding how organizations operate, identifying opportunities for improvement and using technology to solve problems and optimize processes.\n\n[es.linkedin.com/in/hermesrm](https://es.linkedin.com/in/hermesrm)\n[github.com/hermesrm](https://github.com/hermesrm)`,
          },
        },
      },
    },
    contact: {
      type: "dir",
      name: "contact",
      children: {
        content: {
          type: "file",
          name: "content",
          content: {
            es: `[contacto@herzkrom.com](mailto:contacto@herzkrom.com)`,
            en: `[contact@herzkrom.com](mailto:contact@herzkrom.com)`,
          },
        },
      },
    },
  },
};

export { fileSystem };
