import { ServiceUsuario } from "@/Services/ServiceUsuario";

export class PresenterUsuario{
    service : ServiceUsuario;
    constructor(){
        this.service = new ServiceUsuario();
    }
    async login(email : string, senha : string){
        return this.service.login(email, senha);
    }
    async validUserData(){
        return true;
    }
    async createUser(nome: string, login : string, senha : string){
        const valid = await this.validUserData();
        if(!valid){
            return;
        }
        return await this.service.createUser(nome, login, senha);
    }
    async verifyEmailCode(email: string, code : string){
        return this.service.verifyEmailCode(email, code);
    }
    async verifyIfIsLogged(){
        return this.service.verifyIfIsLogged();
    }
    async logout(){
        return this.service.logout();
    }
    async sendPasswordResetEmail(email: string){
        return this.service.sendPasswordResetEmail(email);
    }
    async resetPassword(email: string, code: string, newPassword: string){  
        return this.service.resetPassword(email, code, newPassword);
    }
}
