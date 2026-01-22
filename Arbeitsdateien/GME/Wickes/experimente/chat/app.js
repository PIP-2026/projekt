#!/usr/bin/node
"use strict" ;
const LOCALHOST = "127.0.0.1" ; // 192.168.189.59
const LOCALPORT = 4141 ; // 80

/*************************/
/****** BASIC SETUP ******/
/*************************/
import express from 'express';
import http from 'http' ;
import { fileURLToPath } from 'url' ;
import { dirname } from 'path' ;

const __filename = fileURLToPath( import.meta.url ) ;
const __dirname = dirname( __filename ) ;

var app = express();

var server = http.createServer(app);

app.use('/client',express.static(__dirname + '/client'));
app.use( express.json() ) ;

// defines route for GET requests
app.get('/',function(request, response) {
	response.sendFile(__dirname + '/client/index.html');
});

// define routes for POST requests
app.post('/helloiam',function(request, response) {
	response.json( { message: 'Hi ' + request.body.name + "!", wave: '👋', user: request.body, hint: 'Use /helloiam/addme to get put in the database.' } );
});

app.post('/helloiam/addme',function(request, response) {
	response.json( { message: 'Hi ' + request.body.name + "!", wave: '👋', user: request.body, hint: 'Oops, I can\' actually add you yet. The bunnies are working on it.', the_bunnies: '💻🐇 💻🐇 💻🐇 💻🐇' } );
});

// define routes for PUT requests
app.put('/helloiam/:id',function(request, response) {
  const userId   = request.params.id ;
  const userInfo = request.body ;
	response.json( { message: 'Hi ' + userInfo.name + '! Your data has been updated.', wave: '👋', user: userInfo, hint: 'Oops, I can\' actually change anything yet. The bunnies are working on it.', the_bunnies: '💻🐇 💻🐇 💻🐇 💻🐇' } ) ;
});

// define routes for PATCH requests
app.patch('/helloiam/:id',function(request, response) {
  const userId   = request.params.id ;
  const userInfo = request.body ;
	response.json( { message: 'Hi ' + userInfo.name + '! Your data has been patched.', wave: '👋', user: userInfo, hint: 'Oops, I can\' actually change anything yet. The bunnies are working on it.', the_bunnies: '💻🐇 💻🐇 💻🐇 💻🐇' } ) ;
});

// define routes for DELETE requests
app.delete('/helloiam/:id',function(request, response) {
  const userId   = request.params.id ;
  const userInfo = request.body ;
	response.json( { message: 'Hi ' + userInfo.name + '! Your data has been deleted.', wave: '👋', user: userInfo, hint: 'Oops, I can\' actually change anything yet. The bunnies are working on it.', the_bunnies: '💻🐇 💻🐇 💻🐇 💻🐇' } ) ;
});

/*************************/
/********* MYSQL *********/
/*************************/

import { createConnection } from 'mysql2/promise';

let con = await createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "bulletheck",
  namedPlaceholders: true,
});

con.connect(function(err) {
  if (err) throw err;
  console.log("Connected!");
});

let registeredUsers = [] ;

{
  let [ rows, fields ] = await con.execute( "SELECT * FROM players ORDER BY ? ASC LIMIT ?", ['id', 20] );

  rows.forEach(row => {
    // console.log( `  ${fields[0].name}: ${row.id.toString().padStart(2)}, ${fields[1].name}: ${row.name}` ) ;
    registeredUsers.push( row ) ;
  });
}

let post = { "name": 'Bonbon' } ;
let postIntentIsAlreadyRegistered = registeredUsers.some( function(e) { return e.name == post.name ; } ) ;

/** only try to insert a name that's not already present  */
if( !postIntentIsAlreadyRegistered )
{
  let [ okPacket, _  ] = await con.execute("INSERT INTO players SET name = :name", post);

  let [ rows, fields ] = await con.execute("SELECT * FROM players WHERE id = ?", [okPacket.insertId] );
  registeredUsers.push( rows[0] ) ;
}

/*************************/
/******* SOCKET.IO *******/
/*************************/

const SOCKET_LIST = {};

import { Server } from 'socket.io' ;

const io = new Server( server ) ;

io.sockets.on('connection', function(socket){
  var socketId = Math.random();
  SOCKET_LIST[socketId] = socket;

  let randomUser = registeredUsers[Math.floor( Math.random() * registeredUsers.length )] ;
  console.log(`${GenerateTimestamp()} system: New user! Let's call them ${randomUser.name}.`);

  let outgoingMessage = "Hi! Are you " + randomUser.name + "?" ;
  console.log( `${GenerateTimestamp()} server: ${outgoingMessage}` ) ;
  socket.emit('addToChat', outgoingMessage );

  socket.on('sendMsgToServer',function(data){
    console.log( `${GenerateTimestamp()} ${data}`);
    for(var i in SOCKET_LIST){ SOCKET_LIST[i].emit('addToChat', data); }
  });

  socket.on('disconnect',function(){delete SOCKET_LIST[socket.id];});
});

function GenerateTimestamp() { return `[${new Date().toLocaleTimeString("en-GB")}]` ; }

server.listen(LOCALPORT,LOCALHOST);
console.log(`Server listening on: http://${LOCALHOST}:${LOCALPORT}`);