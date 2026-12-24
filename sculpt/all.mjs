// Rebuilds every character model into models/*.glb.
import{spawnSync}from'child_process';for(const id of['peanut','cloakzy','hutch','gingy','summit','coconut','gimmick'])spawnSync(process.execPath,['sculpt/characters.mjs',id],{stdio:'inherit'});
