import { ServiceUsuario } from "@/Services/ServiceUsuario";

export class PresenterUsuario{
    service : ServiceUsuario;
    constructor(){
        this.service = new ServiceUsuario();
    }
    async loginGoogle(credencial : string){
        return this.service.loginGoogle(credencial);
    }
    async verifyIfIsLogged(){
        return this.service.verifyIfIsLogged();
    }
    async logout(){
        return this.service.logout();
    }
}
