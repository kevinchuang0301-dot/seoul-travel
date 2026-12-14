// Shared site version watcher. Runs on all three pages; never updates while offline.
(()=>{
	"use strict";
	const CURRENT_VERSION="202612140007";
	const POLL_INTERVAL=60000;
	const RETRY_INTERVAL=15000;
	let checking=false;
	let pendingVersion=null;
	let lastCheck=0;
	let lastNavigationVersion=null;

	function editorIsOpen(){
		const editor=document.getElementById("editor");
		return Boolean(editor&&!editor.classList.contains("hide"));
	}
	function canReload(){
		return navigator.onLine&&document.visibilityState==="visible"&&!editorIsOpen();
	}
	function reloadForVersion(version){
		if(!canReload()||lastNavigationVersion===version)return;
		const key="seoul-site-reload-"+version;
		try{
			if(sessionStorage.getItem(key)==="1")return;
			sessionStorage.setItem(key,"1");
		}catch(e){console.warn("無法記錄版本切換",e)}
		lastNavigationVersion=version;
		const next=new URL(location.href);
		next.searchParams.set("site_version",version);
		location.replace(next.href);
	}
	async function checkVersion(){
		if(checking||!navigator.onLine||document.visibilityState!=="visible")return;
		checking=true;
		lastCheck=Date.now();
		try{
			const response=await fetch("./version.json",{cache:"no-store"});
			if(!response.ok)return;
			const data=await response.json();
			if(typeof data.version!=="string"||!/^[0-9]{12}$/.test(data.version))return;
			if(data.version!==CURRENT_VERSION){
				pendingVersion=data.version;
				reloadForVersion(data.version);
			}
		}catch(e){
			// Keep the last cached page usable without interrupting offline reading.
		}finally{checking=false}
	}
	function onActivity(){
		if(pendingVersion){
			reloadForVersion(pendingVersion);
		}else if(Date.now()-lastCheck>10000){
			checkVersion();
		}
	}
	window.addEventListener("online",onActivity);
	window.addEventListener("focus",onActivity);
	document.addEventListener("visibilitychange",()=>{
		if(document.visibilityState==="visible")onActivity();
	});
	setInterval(()=>{
		if(pendingVersion)reloadForVersion(pendingVersion);
		else checkVersion();
	},POLL_INTERVAL);
	// An open editor may finish between checks; refresh soon after closing it.
	setInterval(()=>{
		if(pendingVersion)reloadForVersion(pendingVersion);
	},RETRY_INTERVAL);
	checkVersion();
})();
