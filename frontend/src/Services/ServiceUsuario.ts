export class ServiceUsuario{
    backendURL : string;
    constructor(){
        this.backendURL = import.meta.env.VITE_API_URL;
    }
    async loginGoogle(credential : string){
        try {
            const response = await fetch(this.backendURL + "/api/login/google", {
                method : "POST",
                headers : {
                    "Content-Type": "application/json",
                    "X-App-Key": import.meta.env.VITE_APP_TOKEN
                },
                credentials: "include",
                body : JSON.stringify({ credential })
            });
            if(!response.ok){
                return;
            }
            return await response.json();
        } catch (error) {
            console.error(error);
            return;
        }
    }
    async verifyIfIsLogged(){
        try {
            const response = await fetch(this.backendURL + "/api/verifyIfIsLogged", {
                method : "GET",
                headers : {
                    "Content-Type": "application/json",
                    "X-App-Key": import.meta.env.VITE_APP_TOKEN
                },
                credentials: "include",
            });
            if(!response.ok){
                return;
            }
            const valid = await response.json();
            if(valid){
                return valid;
            }
            return false;
        } catch (error) {
            console.error(error);
            return;
        }
    }
    async logout(){
        try {
            const response = await fetch(this.backendURL + "/api/logout", {
                method : "POST",
                headers : {
                    "Content-Type": "application/json",
                    "X-App-Key": import.meta.env.VITE_APP_TOKEN
                },
                credentials: "include",
            });
            if(!response.ok){
                return;
            }
            const result = await response.json();
            return result;
        } catch (error) {
            console.error(error);
            return;
        }
    }
}
