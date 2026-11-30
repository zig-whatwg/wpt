// lane smallrt1: a module that touches import.meta only when its functions run.
parent.fetchedUrl = () => import.meta.url;
parent.fetchedResolve = () => import.meta.resolve('./x.js');
parent.loaded++;
