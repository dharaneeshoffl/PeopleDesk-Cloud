import jwt from "jsonwebtoken";
export function authenticate(req,res,next){
 const h=req.headers.authorization||"";const token=h.startsWith("Bearer ")?h.slice(7):null;
 if(!token)return res.status(401).json({message:"Bearer token required"});
 try{req.user=jwt.verify(token,process.env.JWT_SECRET);next();}catch{return res.status(401).json({message:"Invalid or expired token"});}
}
